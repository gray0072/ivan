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
| `art/things.js` | coins, cans, mailbox, signs, cow, boulder, log, house, plants, buried things |
| `render/sky.js` | the sky, clouds, three far layers as strips |
| `render/ground.js` | the road in chunks of 12 m; its coat is kept as pictures of 4 m (a high wall is drawn from paths), the soil is three fills over the whole picture; plants beside the road, water, soft ground over the wheels |
| `render/things.js` | the live things of a run, bridges, both villages, the winch's rope |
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
- `Render.frame(run, alpha, view)`: `view` = `{ w, h, top, bottom` (px under the HUD)`, ghost: { x, y, a, build }, calm, dt, time }`.

## The camera

Calm view: 16.6 m wide in landscape (51 px per metre on 873 × 393), 10.2 m in portrait. It opens by up to 26 % with the speed (from 3 to 16 m/s), and in a jump until the landing place is in the picture (at most to one half). The machine stands at 37 % of the width at rest and at 25 % at full speed. Up and down it follows a mean of the machine and the road ahead with a critically damped spring; it never loses the machine. The only shake is a nod of about 3 px after a hard landing (`view.calm` switches it off).

## Quality and memory

`high` 2 device pixels per CSS pixel, `medium` 1.5, `low` 1.25 with fewer specks and no moving grass. `auto` starts high and goes one step down after three seconds of frames longer than 21 ms; it never goes up by itself. `Render.release()` gives every kept picture back; it runs by itself when the page is hidden, and the next frame paints them again (docs/mobile.md). A dead canvas is replaced; set `Render.onCanvas = (canvas) => …` to bind listeners again, or keep them on a parent.

## Speed

What a drawing costs when the processor draws it (measured, 100 pictures of 100 × 40 px): copied 1:1 on whole pixels 0.4 ms, scaled 3 ms, turned or sheared 7 ms, 100 strokes 0.6 ms, a plain fill over the whole phone 0.1 ms. Hence:

- the sky and the far layers are copied on whole pixels, and only where a nearer layer or the road does not hide them (`SOLID` in `render/sky.js`: how much of a shape has no gaps; give it for a new shape);
- trees and bushes breathe (a scale), only grass and flowers sway (a shear);
- the soil is three plain fills; still things are bitmaps, never one path at a time.

`LOOK=perf` logs both ways of drawing, 240 frames of a drive at 873 × 393 with 2 device pixels, each followed by reading one pixel back so that the raster work is counted: `?card` (the graphics card) and `?soft` (the processor alone).

## Night

`nightArt` (`art/palettes.js`) makes the night of any region from its palette: dark blue sky, stars, moon, blue far layers, glow-worms. `Render` lays the darkness with the soft lamp over it (`track.weather === 'night'`; caves: `run.dark`, darker and without the moon).

## How to add

**A region:** an entry in `REGION_ART` (`art/palettes.js`) is enough to be playable: sky (3 colours from the top), sun, cloud, `layers` (shape, height, speed, colours, seed), `soil` (3 tones), `lip` (the verge), `leaf` (3 greens), `trees` and `small` (kinds of `PLANT`), `bury`, `haze`, `air`, `light` (below 0.6 the lamps are on). All seven regions have their palette. What is still a stand-in for regions 2–7: the plants listed in `NEAR` in `art/things.js` show the nearest existing one until they are drawn in `PLANT`.

**A far shape:** a function in `DO` of `render/sky.js`; draw through `wrap()` so that the strip joins end to end.

**A surface:** an entry in `SURFACE_LOOK` and, for a new texture, a `kind` in `decorate` of `render/ground.js`.

**A part:** a function in `ENGINE`, `ENERGY` or `GADGET` of `art/parts.js` (an energy also needs its window in `GAUGE`), a gear in `DRAW` of `art/gear.js`. It must be told from the others at 20 px: its own silhouette first, its own colour second.

**A cargo kind:** a function in `DRAW` of `art/cargo.js` (half width, half height, stage), or in `LIVE` when it moves by itself.

**A thing on the road:** a picture in `PIC` of `art/things.js`, a case in `back` or `solid` of `render/things.js`, its picture in `render/profile.js`.

## Looking at it

`tools/look.html` opened from `file://`: sheets of machines, parts, cargo, faces, plants and profiles, and three deliveries to drive with the arrow keys. Pictures:

`LOOK=cars,s1 bash hill-courier/tools/cpu4.sh node --experimental-websocket tools/cdp.js hill-courier/tools/look.js <outdir> --port <port>` (`LOOK` = the beginnings of the names; empty: all). `LOOK=perf` measures a frame: drawn, then one pixel read back, so that the raster work is counted.
