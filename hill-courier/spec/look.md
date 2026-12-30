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
| `art/car.js` | the machine from `Build.geometry`, layers `back` and `front` with the cargo between them |
| `art/people.js` | the courier, the villagers (`FOLK`) |
| `art/cargo.js` | every kind, whole / hurt / broken (`hp` over 0.88 / over 0.45 / below) |
| `art/things.js` | coins, cans, mailbox, signs, cow, boulder, log, a plain house |
| `art/plants.js` | `PlantsArt`: plants and rocks beside the road (`plant`, list `PLANTS`), buried things (`bury`), the small inhabitants (`critter`, list `CRITTERS`) |
| `art/villages.js` | `VillageArt`: the house and the landmark of a region, asleep (0) to awake (1) |
| `art/skydrop.js` | `SkyDropArt`: the rival, its moods, its parcel, its speech pictures (no words) |
| `render/sky.js` | the sky, clouds, three far layers as strips |
| `render/ground.js` | the road in chunks of 12 m; its coat is kept as pictures of at most 3 × 3 m that follow slopes and walls, the soil is three fills over the whole picture; plants and inhabitants beside the road, water, soft ground over the wheels; `Blocks`: what stands over a tunnel, and the hollow behind |
| `render/things.js` | the live things of a run, bridges, thin ice, both villages, the winch's rope |
| `render/dangers.js` | `Dangers`: the avalanche and the rock fall at `run.event.x`, their warning at the left edge, SkyDrop in a race |
| `render/effects.js` | particles from events and from wheel spin and exhaust, speed lines, the region's air |
| `render/camera.js` | the camera |
| `render/profile.js` | the scouting picture and the strip |
| `render/render.js` | `Render`: the frame, quality, single drawings for the screens |

## Render for the screens

All work on any 2D context whose units are CSS pixels, at any pixel ratio.

- `Render.car(ctx, build, pose)`: `pose` = `{ x, y` (px: the road under the middle of the wheelbase)`, scale` (px per metre)`, a, t, mood, cheer, energy, cargo: [kinds], roll, xray, com, mud, wear, driver, still, shadow }`. `xray` shows the parts over the wheels (garage), `com` marks the centre of mass, `roll` turns the wheels by metres rolled. Returns the geometry: a handle is at `x + gx * scale`, `y - (gy - g.road) * scale`.
- `Render.part(ctx, id, x, y, size, paint)`: any engine, energy, gear or gadget as a picture round x, y.
- `Render.cargo(ctx, kind, x, y, size, { hp, t, fear, a })`, `Render.driver(ctx, x, y, size, { mood, t, cheer })` or `{ who: 'otto' | 'granny' | 'farmer' | 'girl' | 'baker' | 'boy', wave }`.
- `Render.profile(ctx, track, { x, y, w, h }, { car, fail, best, strip, from, to })`: returns `{ X(x), Y(x) }` for labels.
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

**Thin ice** is a bridge of type `weak` in region 4 (or with `ice: true`).

## Quality and memory

`high` 2 device pixels per CSS pixel, `medium` 1.5, `low` 1.25 with fewer specks, no moving grass and pictures copied without a filter (the machine keeps it). `auto` starts high and goes one step down after three seconds of frames longer than 21 ms; it never goes up by itself. `Render.release()` gives every kept picture back; it runs by itself when the page is hidden, and the next frame paints them again (docs/mobile.md). A dead canvas is replaced; set `Render.onCanvas = (canvas) => …` to bind listeners again, or keep them on a parent.

## Speed

What a drawing costs when the processor draws it (measured, 100 pictures of 100 × 40 px): copied 1:1 on whole pixels 0.4 ms, scaled 3 ms, turned or sheared 7 ms, 100 strokes 0.6 ms, a plain fill over the whole phone 0.1 ms. Hence:

- the sky and the far layers are copied on whole pixels, and only where a nearer layer or the road does not hide them (`SOLID` in `render/sky.js`: how much of a shape has no gaps; give it for a new shape);
- trees and bushes breathe (a scale), only grass and flowers sway (a shear);
- the soil is three plain fills; still things are bitmaps, never one path at a time;
- a big picture that is turned or scaled has no empty border (`trim` of `Sprites.get`); what lies on a turned thing is painted into its picture (the dirt on a wheel);
- fog keeps its size on the screen, so that it is a plain copy.

**No picture is painted in the middle of a drive.** `Render` makes a list of all the pictures the drive will need (`plan`) and paints one a frame, and the road 45 m ahead; `Render.prepare` does it all at once (0.2 s to 1.3 s in headless Chrome on the work PC). A new thing that is drawn from `Sprites` belongs into `plan`, `Things.prepare` or `Dangers.prepare`. `node tools/render-check.js` fails when a prepared drive still paints more than three.

Measured in headless Chrome on the work PC (shared with other jobs), `valley-1`, 873 × 393 at 2 device pixels, 240 frames, three runs each, ms per frame, best tenth / median:

| | before session 2b | after |
|---|---|---|
| graphics card (`?card`) | 4.2–4.7 / 4.7–5.3, longest 13–202 | 4.0–5.0 / 4.8–5.7, longest 18–29 |
| processor alone (`?soft`), high | 8.0–10.7 / 10.0–13.7, longest 22–26 | 8.4–8.7 / 9.8–10.0, longest 14–18 |

The processor alone, after, one run each: medium 5.0 / 6.0, low 3.3 / 4.0; at high the forest 14.4 / 16.5, the canyon 7.7 / 9.9, the snow 15.7 / 16.2. The goal of 4 ms is reached only at `low`. In a real drive after `Render.prepare` (6 s each in valley, forest, snow) no picture was painted, and our own work took at most 7.5 ms in a frame.

`LOOK=perf` logs both ways of drawing, 240 frames of a drive at 873 × 393 with 2 device pixels, each followed by reading one pixel back so that the raster work is counted: `?card` (the graphics card) and `?soft` (the processor alone).

## Night

`nightArt` (`art/palettes.js`) makes the night of any region from its palette: dark blue sky, stars, moon, blue far layers, glow-worms. `Render` lays the darkness with the soft lamp over it (`track.weather === 'night'`; caves: `run.dark`, darker and without the moon).

## How to add

**A region:** an entry in `REGION_ART` (`art/palettes.js`) is enough to be playable: sky (3 colours from the top), sun, cloud, `layers` (shape, height, speed, colours, seed), `soil` (3 tones), `lip` (the verge), `leaf` (3 greens), `trees` and `small` (kinds of `PLANT`), `bury`, `haze`, `air`, `light` (below 0.6 the lamps are on). Optional: `fog` (strength of the haze), `mist` (banks of fog over the verge, a colour), `block` (what a tunnel is made of: `roots`, `rock`, `ice`), `strata` (level layers in the soil, a colour), `life` (kinds of `CRITTERS`). Regions 1 to 4 are finished. Regions 5 to 7 have a palette and stand-ins: the plants in `NEAR` of `art/plants.js` show the nearest existing one, their villages look like the valley's, they have no inhabitants.

**A plant or an inhabitant:** a function in `PLANT` or `CRITTER` of `art/plants.js`. Its box must hold all of it, also the glow. A road can place any plant as scenery: `['thing', 'den', dx, dy]`; chance then keeps its own plants away from it.

**A village:** a style in `art/villages.js` (house and landmark, both take `on` 0 to 1).

**A far shape:** a function in `DO` of `render/sky.js`; draw through `wrap()` so that the strip joins end to end.

**A surface:** an entry in `SURFACE_LOOK` and, for a new texture, a `kind` in `decorate` of `render/ground.js`.

**A part:** a function in `ENGINE`, `ENERGY` or `GADGET` of `art/parts.js` (an energy also needs its window in `GAUGE`), a gear in `DRAW` of `art/gear.js`. It must be told from the others at 20 px: its own silhouette first, its own colour second.

**A cargo kind:** a function in `DRAW` of `art/cargo.js` (half width, half height, stage), or in `LIVE` when it moves by itself.

**A thing on the road:** a picture in `PIC` of `art/things.js`, a case in `back` or `solid` of `render/things.js`, its picture in `render/profile.js`.

## Looking at it

`tools/look.html` opened from `file://`: sheets of machines, parts, cargo, faces, plants, villages with SkyDrop and the inhabitants (`folk`), and profiles, and three deliveries to drive with the arrow keys. Pictures:

`LOOK=cars,s1 bash hill-courier/tools/cpu4.sh node --experimental-websocket tools/cdp.js hill-courier/tools/look.js <outdir> --port <port>` (`LOOK` = the beginnings of the names; empty: all; `f-` forest, `c-` canyon, `w-` snow; `GREY=1` takes each scene once more in grey). The scenes of regions 2 to 4 stand on short show roads, `tools/look-roads.js`, which are not a part of the game. `LOOK=perf` measures a frame: drawn, then one pixel read back, so that the raster work is counted.
