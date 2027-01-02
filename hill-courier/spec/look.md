# The look: style, palettes, how to add to it

Canvas 2D, everything drawn by code, no picture files. `art/` draws single things in metres, `render/` puts a frame together. Neither changes the run.

## Style

- **A bright, warm cartoon.** Big round shapes, one dark plum outline (`Ink.LINE` `#2b1b2f`, never black), a flat colour with one shade and one light.
- **Shadows go to violet, lights to warm yellow** (`Ink.dark`, `Ink.light`), never to grey. The light stands top left on things, the sun is where the palette puts it.
- **Outlines:** body of the machine 5.5 cm (`Ink.W`), parts 3 cm, cargo 3.6 cm, wheels 4.2 cm; plants a darker tone of their own colour, the far layers none. So the machine and its load come forward and the background goes back.
- **Air perspective:** each far layer is paler (`haze`); the plants are at full colour but without the plum outline.
- **The machine is the star.** Nothing else on the screen uses a big area of a pure paint colour next to it. Dust, smoke and leaves are small, short and behind or below the machine; nothing covers the road ahead.
- **Faces only where they help:** the driver, the animals, the headlight as an eye.
- Moods of the driver (`People.MOODS`): calm, happy, joy, scared, focus, ouch, sad; `render/render.js` `moodOf` chooses from the run.

## Units and the convention of every drawing function

Metres, **y up**, angles counter-clockwise, as in the sim. The caller sets the transform (`ctx.scale(k, -k)`). A still drawing goes through `Sprites.get(key, [x0, y0, x1, y1], draw)`, which paints it once at `Sprites.ppm` device pixels per metre; `Sprites.put` blits it, `Sprites.at` with a turn and a sway, `Sprites.breathe` for trees. The key must hold everything the picture depends on. Clipping and many small strokes are fine inside a sprite and not outside one.

## Files

| File | What |
|---|---|
| `art/ink.js` | `Ink`: colours, outlined shapes, repeatable chance (`rng`, `hash`, `noise`); `Sprites`: the kept pictures, 12 Mpx at most, the oldest go first |
| `art/palettes.js` | `PAINTS`, `SURFACE_LOOK` (each surface's coat), `REGION_ART` (each region), `regionArt(id)` |
| `art/gear.js` | wheels of every gear, clogging, the tracks' belt, springs |
| `art/parts.js` | engines, energies with their live gauge, gadgets, `icon` |
| `art/car.js` | the machine from `Build.geometry`, layers `back` and `front` with the cargo between them. **The load is always seen:** a rear wheel or a belt that stands high before the bed (`covers`) is painted first, then the bed and the load, and `front` is only the near wall; otherwise the rear wheel stands in `front`. After a change look at the sheets `loads`, `loads-mixed` and `loads-small` of `tools/look.js` (gears, wheels, lengths, heights and beds in one picture) |
| `art/people.js` | the courier, the villagers (`FOLK`) |
| `art/cargo.js` | every kind, whole / hurt / broken (`hp` over 0.88 / over 0.45 / below) |
| `art/things.js` | coins, cans, mailbox, signs, cow, boulder, log, a plain house |
| `art/plants.js` | `PlantsArt`: plants and rocks beside the road (`plant`, list `PLANTS`), buried things (`bury`), the small inhabitants (`critter`, list `CRITTERS`) |
| `art/plants-far.js` | adds the plants and inhabitants of regions 5 to 7, and `LIGHT`: what shines in the dark |
| `art/villages.js` | `VillageArt`: the house and the landmark of a region, asleep (0) to awake (1) |
| `art/villages-far.js` | adds the smiths, the stone huts, the Moon base, and the lighthouse |
| `art/skydrop.js` | `SkyDropArt`: the rival, its moods, its parcel, its speech pictures (no words) |
| `render/sky.js` | the sky, clouds, three far layers as strips |
| `render/ground.js` | the road in chunks of 12 m; its coat is kept as pictures of at most 3 × 3 m that follow slopes and walls, the soil is three fills over the whole picture; plants and inhabitants beside the road, water, soft ground over the wheels; `Blocks`: what stands over a tunnel, and the hollow behind |
| `render/things.js` | the live things of a run, bridges, thin ice, both villages, the winch's rope |
| `render/dangers.js` | `Dangers`: the avalanche, the rock fall and the heap of 1204 parcels at `run.event.x`, their warning at the left edge, SkyDrop in a race |
| `render/effects.js` | particles from events and from wheel spin and exhaust, speed lines, the region's air |
| `render/camera.js` | the camera |
| `render/profile.js` | the scouting picture and the strip |
| `render/render.js` | `Render`: the frame, quality, single drawings for the screens |
| `render/caves.js` | layer: dark zones as caves (wall, face of the mountain, stalactites), lights after the darkness, the edges of low roofs |
| `render/lava.js` | layer: pools of lava and pits with lava, hot ground, the rising lava of an event `lava` |
| `render/weather.js` | layer: the storm (`gale`), wind socks, streaks, scraps of cloud, the cable road, lightning |
| `render/barriers.js` | `BarrierArt` and its layer: what bars the road (post barrier, beam, stumps, grid, fence with the hen), bogs, slime, bad air, the boards before thin ice and low tunnels; the small signs (`tags`) for the scouting and the garage, the posts for the strip of the drive |
| `render/onlookers.js` | `Onlookers`, layer: who looks on at the hard places (the giant snail, the judge at the ski jump, the keepers in the huts) and the stamp for who got past |
| `render/finale.js` | layer: the last delivery, the lighthouse and the view over all villages |
| `render/telescope.js` | layer: the last picture of the Moon (after delivery 33), drawn in CSS pixels over the road |

The **layers** load after `render/render.js` and join the frame with `Render.add({ … })` (its hooks are described there). Without a layer's file the game runs, only that picture is missing.

## Render for the screens

All work on any 2D context whose units are CSS pixels, at any pixel ratio.

- `Render.car(ctx, build, pose)`: `pose` = `{ x, y` (px: the road under the middle of the wheelbase)`, scale` (px per metre)`, a, t, mood, cheer, energy, cargo: [kinds], roll, xray, com, mud, wear, driver, still, shadow, bowl }`. `bowl`: no air here (the Moon): a glass bowl over the head, and an engine that burns has its bottle of air. `xray` shows the parts over the wheels (garage), `com` marks the centre of mass, `roll` turns the wheels by metres rolled. Returns the geometry: a handle is at `x + gx * scale`, `y - (gy - g.road) * scale`.
- `Render.part(ctx, id, x, y, size, paint)`: any engine, energy, gear or gadget as a picture round x, y.
- `Render.cargo(ctx, kind, x, y, size, { hp, t, fear, a })`, `Render.driver(ctx, x, y, size, { mood, t, cheer })` or `{ who: 'otto' | 'granny' | 'farmer' | 'girl' | 'baker' | 'boy', wave }`.
- `Render.profile(ctx, track, { x, y, w, h }, { car, fail, best, strip, from, to, load, steep })`: `load` paints the signs red that stop this machine, `steep` is `Gauges.steepest`; returns `{ X(x), Y(x) }` for labels.
- `Render.backdrop(region, t, x)`: the far scenery alone on the main canvas (title, map).
- `Render.frame(run, alpha, view)`: `view` = `{ w, h, top, bottom` (px under the HUD)`, ghost: { x, y, a, build }, calm, dt, time, alive }`. `alive: true`: this delivery was done before, so its village is awake from the start.
- `Render.prepare(run)`: paints everything this drive will need. Call it while a screen still covers the road. Without it the frames do the same work in small steps, so it is not a duty.

## The camera

Calm view: 16.6 m wide in landscape (51 px per metre on 873 × 393), 10.2 m in portrait. It opens with the speed so that at least 1.5 s of road ahead are in the picture (`AHEAD` in `render/camera.js` aims at 1.6 s), and in a jump until the landing place is in it (at most ×2.7, `LEAST`). The price: at 24 m/s the machine is small. The machine stands at 37 % of the width at rest and at 14 % at full speed. `node tools/camera-check.js` proves both on the reference phone. Upright (portrait) the picture is too narrow for that: there it is 1 s and at most ×1.9. Up and down it follows a mean of the machine and the road ahead with a critically damped spring; it never loses the machine. The only shake is a nod of about 3 px after a hard landing (`view.calm` switches it off).

## Regions 2 to 4: what makes each one known at a glance

| Region | Light and colour | Its signs | Road |
|---|---|---|---|
| Mushroom Forest | teal morning, shafts of light, fog in banks | giant mushrooms with lit windows, root arches, lanterns, mushrooms on legs, snails with a parcel | dark wet mud with bubbles, tunnels of roots, rope bridges between two mushroom trunks |
| Red Canyon | hot blue over orange | table mountains with gates, arches, cacti, mine carts, meerkats, lizards in sun glasses | sand that flies up in a fan, layered red rock, marks of sticky wheels on high walls, props and lamps in tunnels |
| Snow Pass | cold blue, warm yellow windows | snowy firs, ice, snowmen, a sleeping bear's den, penguins | drifts over the wheels, ice with a pale reflection, thin ice over dark water that cracks under the load, breath and snowfall |

**The dangers:** the front is drawn exactly where `run.event.x` kills. While it is left of the picture its first clouds lean in at the edge; stones hop ahead of the rock fall. When lost it rolls over the machine, when won it comes to rest.

**SkyDrop:** proud at the start, boasts when ahead, panics when passed, loses its parcel after 55 % of the way, sulks on the ground when beaten, cheers when it wins. It speaks in pictures: cup, snail, clock, heart.

**The bottle of air** (`PartsArt.bottle`, `bottle` and `hose` in `art/car.js`): on the Moon every engine that burns carries one, in the drive, in the garage and on the small pictures (pose `bowl`). It stands behind the cab, over the bed and behind the load, so no wheel, part or piece of cargo is hidden. The blue air goes down with the tank; the needle, a bulge in the hose and a puff that freezes and falls (`render/effects.js`, no air, so it flies as far as it was thrown) come at the same beat, faster with the gas. An electric machine has nothing.

**A speed that changes is never multiplied by the time.** `sin(t * speed)` or `x + wind * t` races as soon as the speed changes, and worse the longer the page is open. Add up what every frame adds: `Ink.phase(key, rate, t)`, or a place kept as a share of the width (the clouds in `render/weather.js`; the width changes with the zoom). `tools/render-check.js wind` checks it after half an hour with gusts and a zooming camera.

**Thin ice** is a bridge of type `weak` in region 4 (or with `ice: true`). Dark cracks from the first look, a board with its limit before it; on the scouting and the strip a pale sheet with cracks, never planks.

**The hard places are told from afar, each by its own colour and its own things:**

| Place | How one knows it |
|---|---|
| Bog | dark green, reeds with brown heads, moss, bubbles, a sunken wagon wheel, a boot, a frog |
| Snail slime (the surface `glaze` in a region with `names: { glaze: 'slime' }`) | green silver, bubbles that burst, threads from the wheels; the giant snail sleeps at the top, wakes when one hangs on the rope and bows when one is up. All words say slime, never ice |
| Mirror ice (`glaze` elsewhere) | nearly white, stars of light, the whole machine upside down in it |
| Salt river (a region with `names: { water: 'salt' }`) | red water, white crust on both banks and floes of salt |
| Ski jump (a slope of `glaze` up to a gap) | small flags up to the edge; behind the landing a penguin on a high chair, who shows marks from 5 to 10 (soft and level is good) |
| Low tunnel (lower than `BARRIER.lowRoof`) | a board "≤ x m" before it, unless a beam before it is no higher; on the scouting the glacier has icicles, the big root stands on its feet |

**A barrier that only stops** has a keeper with a habit: he pours tea, stamps letters, looks at the load through a big glass, or reads the paper (`KEEP` in `render/onlookers.js`, chosen by the number of the road). He salutes who may pass. The arm comes down to the right; behind a machine that has passed it comes down to the left, so it never lies across one that rolls back.

**Who gets past a hard place** (event `barPassed`) has a stamp "PASSED" on the load for 0.46 s with one short sound, once per place and run; the hen claps, the snail bows.

**Signs never lie on each other.** `BarrierArt.tags` looks for a free place for each: over its barrier, higher, or a little aside with its post aslant; the house, the mailboxes, the tunnels, the finish and the sign of the steepest hill keep theirs. In the garage the words about the last try go where no sign is. The strip of the drive has no words: a striped post for what bars the road, a dot for a mailbox, a cross, all on the line and none over another; the machine points at the line from above.

## Regions 5 to 7

| Region | Light and colour | Its signs | Road |
|---|---|---|---|
| Kettle Volcano | warm night: indigo over ember orange | volcanoes with a plume, basalt columns, trees with glowing leaves, kettles on legs that whistle, the giant kettle of the smiths | caves with crystals, glowing mushrooms and lanterns; hot ground with glowing cracks; lava |
| Storm Summit | cool blue over a pale warm horizon, a sea of clouds below | firs grown to one side, cairns, heather, the old cable road, flags, a marmot that holds on to its post | rope bridges in the wind |
| The Moon | violet night, bright dust, the Earth with six lights and the turning lamp on its dark side | spires with holes, craters, stiff flags, a rover, flowers under glass, moonlings, a base of domes | pale dust, no smoke, dust that falls in slow bows |

- **The rule of the caves:** what is safe glows cool and calm (crystals, mushrooms, lanterns stand behind the road); what one can hit or burn on glows warm: the underside of a low roof has an orange line with lamps, its nose a striped board; below 2.35 m of room the line is redder. Nothing is painted over the machine: a light fades out as the machine comes near, there its own lamp does the work.
- **A zone `dark`** needs nothing else: the mountain with both mouths, the wall and the ceiling come from it. `art.cave` gives the tones and what grows there; a region without it (No. 30 on the summit) lends them from the Kettle (`Caves.of`). No weather comes in: rain and snow are cut off at the mouth, and the cable road and the clouds are drawn before the mountain, so they lie behind it (`weather.js` is loaded before `caves.js`).
- **Darkness** is fifteen steps round the machine and along the beam: one picture (`lights`), painted once and turned with the machine, on a small canvas of a quarter of the screen each way and laid over the picture with the nearest pixel (`darkness` in `render/render.js`); the soft lights go into the same small canvas: the glows (hook `glow`) and the beam of the lamp, so the big canvas is covered once and not a dozen times. What shines is painted sharp after it (hook `shine`). `o.night` is how dark it is, `o.lit(plant)` how much a glowing plant shines by itself; one that does stands still, else its two pictures would not match.
- **The sky behind a cave's wall is not painted:** a layer says with `covers(V)` from where to where it hides everything.
- **Lava** (zone `lava`): its surface stands at `y1`, or on the road when the zone is higher than the road. A pit with lava at its bottom (`['gap', len, depth, 'lava']`) is known by its zone lying below the road. **Hot ground** is a zone `hot` or the surface `lava`: dark crust, glowing cracks. **The rising lava** (event `lava`, `run.event.y`) is one level under the whole road: the road is a cut through the earth, so one sees it climb there as a glowing line, and where the road lies lower it is a lake. The camera keeps its surface in the picture as long as the road ahead has room too, cracks of fire run up from it, and it glows from below. After the delivery it boils over behind the finish: the camera goes back and shows the whole lake (`Render.hold`, 4.2 s). **A burning engine beside a load that hates heat** glows in a hot zone, its flames reach for the load, and the fuses throw sparks as the load gets worse (`cook()` in `render/lava.js`); an electric one shows nothing.
- **Loops** stand on two feet, lamps run round them the way one drives, and the half that lets the machine pass is pale. The camera never turns: near a loop it stands before the whole circle, on a ceiling it looks a little lower. The foot, the ceiling and the edge of an `overhang` are the block of a fork; its real underside has the warm line of a low roof, the ceiling one drives on has none. `camera-check.js` proves both.
- **Wind:** `gale(x)` (`render/weather.js`) is the wind of the zones with the gusts of the sim, 1 = 1500 N/m². Grass, flags, wind socks, gondolas, the marmot, the scarf and the rain all read it, so the picture shows what the machine feels.
- **Lightning** is one thin bolt far away every 9 to 16 s; the sky grows 15 % lighter and dark again within a second. `view.calm` and low quality switch it off.
- **The last delivery** (the cargo is the lamp): the day goes on the way up; at the finish the lamp flies into its room, the light turns, the clouds open and the six villages light up one after another in their colours, 9 s in all; the pedals fade away for it. `Render.hold(run)` tells the game how many seconds the picture wants before a screen covers it (0 for every other road). `Render.vista(t, { bottom })` paints the same view alone, above `bottom` px of words: the first picture of the ending goes on where the drive stopped. The measure of the view is the height or the width of the screen, whichever is short, so it works upright too.
- A crashed SkyDrop as scenery: `['thing', 'skydrop', dx, 0]`. As a cargo it is `drone`.

## Quality and memory

`high` 2 device pixels per CSS pixel, `medium` 1.5, `low` 1.25 with fewer specks, no moving grass and pictures copied without a filter (the machine keeps it). `auto` lets 20 frames pass, then looks at 31: when the middle one took longer than 21 ms it goes one step down and looks again. It comes to rest within some seconds. If the lowest step is hardly faster than the highest was, the screen itself is slow (30 Hz) and it returns to high once. Later only three slow looks in a row lower it, and it never goes up while the game is open. The next visit begins where the last one ended (`hillCourier.quality`), one step higher after a week. `render-check.js` tests it with five kinds of phone.

At most 12 megapixels of pictures are kept, the sky included (`Sprites.room`). `Render.prepare` paints the road ahead only up to 72 % of it, the rest follows during the drive; pieces far behind are given back. `Render.release()` gives every kept picture back; it runs by itself when the page is hidden, and the next frame paints them again (docs/mobile.md). A dead canvas is replaced; set `Render.onCanvas = (canvas) => …` to bind listeners again, or keep them on a parent.

## Speed

What a drawing costs when the processor draws it (measured, 100 pictures of 100 × 40 px): copied 1:1 on whole pixels 0.4 ms, scaled 3 ms, turned or sheared 7 ms, 100 strokes 0.6 ms, a plain fill over the whole phone 0.1 ms. Hence:

- the sky and the far layers are copied on whole pixels, and only where a nearer layer or the road does not hide them (`SOLID` in `render/sky.js`: how much of a shape has no gaps; give it for a new shape);
- trees and bushes breathe (a scale), only grass and flowers sway (a shear);
- the soil is three plain fills; still things are bitmaps, never one path at a time;
- a big picture that is turned or scaled has no empty border (`trim` of `Sprites.get`); what lies on a turned thing is painted into its picture (the dirt on a wheel);
- fog keeps its size on the screen, so that it is a plain copy.

**No picture is painted in the middle of a drive.** `Render` makes a list of all the pictures the drive will need (`plan`) and paints one a frame, and the road 32 m ahead; `Render.prepare` does it all at once (0.2 s to 1.3 s in headless Chrome on the work PC). A new thing that is drawn from `Sprites` belongs into `plan`, `Things.prepare` or `Dangers.prepare`. `node tools/render-check.js` fails when a prepared drive still paints more than three.

Measured in headless Chrome on the work PC (shared with other jobs), `valley-1`, 873 × 393 at 2 device pixels, 240 frames, three runs each, ms per frame, best tenth / median:

| | before session 2b | after |
|---|---|---|
| graphics card (`?card`) | 4.2–4.7 / 4.7–5.3, longest 13–202 | 4.0–5.0 / 4.8–5.7, longest 18–29 |
| processor alone (`?soft`), high | 8.0–10.7 / 10.0–13.7, longest 22–26 | 8.4–8.7 / 9.8–10.0, longest 14–18 |

The processor alone, after session 2b, one run each: medium 5.0 / 6.0, low 3.3 / 4.0. The goal of 4 ms is reached only at `low`. In a real drive after `Render.prepare` (6 s each in valley, forest, snow) no picture was painted, and our own work took at most 7.5 ms in a frame.

Session 3b, the processor alone, `high`, median of each of three runs, ms per frame (the PC is shared: the same code differs by up to a third from one hour to another):

| road | before | after |
|---|---|---|
| `look-forest` | 17.2, 17.0, 15.9 | 7.6, 7.7, 7.6 |
| `look-snow` | 15.9, 15.9, 15.8 | 10.2, 10.1, 9.8 |
| `look-canyon` | 16.0, 16.3, 16.4 | 7.3, 7.0, 7.1 |
| `valley-1` | 10.2, 10.4, 10.2 | 7.6, 7.4, 7.3 |
| `look-summit` | new | 10.2, 10.2, 13.7 |
| `look-moon` | new | 8.3, 8.5, 8.6 |
| `look-lava` | new | 9.4, 9.3, 12.3 |
| `look-volcano`, mostly cave | new | 18.5, 18.5, 18.0 |

Session 3c, deep in the cave of `look-volcano`, both versions in turns in one run on a busier computer (there `valley-1`, `look-forest` and `look-canyon` cost 9.6 to 10.1): before 20.5, 19.8, 20.9, after 13.5, 13.4, 10.6. What helped, the dearest first: the light and the beam as two pictures that are only turned (fifteen paths and a cone in every frame before), the glows in the small canvas, no sky behind the wall, crystals and windows copied once and not twice, no wall under the earth. A cave is still the dearest picture: laying the dark over the whole screen costs 1.5 ms by itself.

**Measuring:** what is drawn into a canvas is only recorded; the work is done when somebody needs the pixels. So leaving out one `drawImage` also leaves out everything that was painted into its source: measure the source by itself before blaming the copy.

`LOOK=perf` logs both ways of drawing, 240 frames of a drive at 873 × 393 with 2 device pixels, each followed by reading one pixel back so that the raster work is counted: `?card` (the graphics card) and `?soft` (the processor alone).

## Night

`nightArt` (`art/palettes.js`) makes the night of any region from its palette: dark blue sky, stars, moon, blue far layers, glow-worms. `Render` lays the darkness with the soft lamp over it (`track.weather === 'night'`; caves: `run.dark`, darker and without the moon).

## How to add

**A region:** an entry in `REGION_ART` (`art/palettes.js`) is enough to be playable: sky (3 colours from the top), sun, cloud, `layers` (shape, height, speed, colours, seed), `soil` (3 tones), `lip` (the verge), `leaf` (3 greens), `trees` and `small` (kinds of `PLANT`), `bury`, `haze`, `air`, `light` (below 0.6 the lamps are on). Optional: `fog` (strength of the haze), `mist` (banks of fog over the verge, a colour), `block` (what a tunnel is made of: `roots`, `rock`, `ice`), `strata` (level layers in the soil, a colour), `life` (kinds of `CRITTERS`). `coat` gives surfaces colours of their own (ash for grass), `cave` what stands in dark zones, `folk` who waits in the village, `bare` no blades of grass, `dark` it is night already in these colours. All seven regions are finished.

**A plant or an inhabitant:** a function in `PLANT` or `CRITTER` of `art/plants.js`. For the far regions the same in `art/plants-far.js`. Its box must hold all of it, also the glow; what shines gets an entry in `LIGHT`. A road can place any plant as scenery: `['thing', 'den', dx, dy]`; chance then keeps its own plants away from it.

**A village:** a style in `art/villages.js` (house and landmark, both take `on` 0 to 1).

**A far shape:** a function in `DO` of `render/sky.js`; draw through `wrap()` so that the strip joins end to end.

**A surface:** an entry in `SURFACE_LOOK` and, for a new texture, a `kind` in `decorate` of `render/ground.js`.

**A part:** a function in `ENGINE`, `ENERGY` or `GADGET` of `art/parts.js` (an energy also needs its window in `GAUGE`), a gear in `DRAW` of `art/gear.js`. It must be told from the others at 20 px: its own silhouette first, its own colour second.

**A cargo kind:** a function in `DRAW` of `art/cargo.js` (half width, half height, stage), or in `LIVE` when it moves by itself.

**A thing on the road:** a picture in `PIC` of `art/things.js`, a case in `back` or `solid` of `render/things.js`, its picture in `render/profile.js`.

## Looking at it

`tools/look.html` opened from `file://`: sheets of machines, parts, cargo, faces, plants, villages with SkyDrop and the inhabitants (`folk`), and profiles, and three deliveries to drive with the arrow keys. Pictures:

`LOOK=cars,s1 bash hill-courier/tools/cpu4.sh node --experimental-websocket tools/cdp.js hill-courier/tools/look.js <outdir> --port <port>` (`LOOK` = the beginnings of the names; empty: all; `f-` forest, `c-` canyon, `w-` snow, `v-` volcano, `u-` summit, `l-` the lamp, `m-` Moon; `GREY=1` takes each scene once more in grey). The scenes of regions 2 to 7 stand on short show roads, `tools/look-roads.js`, which are not a part of the game. `LOOK=perf` measures a frame: drawn, then one pixel read back, so that the raster work is counted.
