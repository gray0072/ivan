# Sky Hub — the contracts

Part of [SPEC.md](../SPEC.md), written by the integrator ([plan.md](plan.md)). What parallel tracks share: ids, coordinates, footprints, the drawing API. **Frozen for a session**: a track that finds a contract wrong works around it with a `// CONTRACT:` note and says so in its report; the integrator changes this file between sessions. How the code is built (the state's shape, the sim's functions) is in [code.md](code.md), written by the sim track.

## 1. Ids

- **Countries:** `se` Sweden, `no` Norway, `fi` Finland, `is` Iceland, `es` Spain, `gr` Greece.
- **Sites:** `capital`, `coast`, `island`, `valley`, `north` (which country has which: SPEC.md › Countries).
- **Terminal kinds:** `dom` (domestic), `intl` (international), `lcc` (low-cost); **sizes** `0` small, `1` medium, `2` large.
- **Building types** (`data/buildings.js` keys; the art draws each):

| Type | What | Footprint, tiles (w × h at dir 0) | Oriented | Tall (not in an approach zone) |
|---|---|---|---|---|
| `runway` | a runway, `len` 1800 / 2500 / 3300 m = 36 / 50 / 66 tiles × 1 tile; drawn by `render/airport.js`, not a sprite | len × 1 | axis x or y | — |
| `taxiway`, `apron`, `road`, `fence` | tile layers, drawn by `render/airport.js` | 1 × 1 | — | — |
| `tunnel` | a road tunnel, `len` 1…8 tiles under the ground between its two ends; takes only its ends (`eachTile`, `tunnelEnds`), the tiles between are free; drawn flat by `render/airport.js` (`drawTunnel`), not a sprite (added 2026-12-19) | (len + 2) × 1 | axis x or y | — |
| `standC` / `standE` / `standF` | painted stands on the apron, drawn by `render/airport.js` | 1 × 1 / 2 × 2 / 2 × 2 | — | — |
| `towerS` / `towerL` | control tower, small / large | 1 × 1 / 2 × 2 | — | yes |
| `fire` | fire station | 3 × 2 | yes | — |
| `parking` / `parkingL` | car park 300 places / multi-storey 2 000 | 2 × 2 / 3 × 3 | — | — / yes |
| `busStop` | bus stop | 1 × 1 | yes | — |
| `rail` | railway station (the line itself comes from the map's edge) | 6 × 2 | yes | yes |
| `bagHall` / `bagSystem` | baggage hall / sorting system | 2 × 2 / 4 × 3 | yes | — |
| `deice` | de-icing pad (pavement + gantries) | 3 × 3 | — | — |
| `snowDepot` | snow-plough depot | 2 × 2 | yes | — |
| `fuel` | fuel farm | 3 × 2 | — | — |
| `cargo` | cargo terminal | 6 × 4 | yes | yes |
| `hotel` / `offices` | hotel / office block | 2 × 2 / 2 × 2 | — | yes |
| `power` | backup power station | 2 × 1 | — | — |
| `solar` | solar field | 4 × 4 | — | — |
| `terminal` | a terminal plot, `kind` + `size` | dom 8 × 3, intl 10 × 5, lcc 8 × 2 | yes | yes |

A tile is **50 m**. "Oriented" buildings have `dir` 0–3 = the side their front faces (a terminal: its **airside**; the landside is the opposite side): `0` = the edge y = 0 (upper right on screen), `1` = the edge x = w (lower right), `2` = the edge y = h (lower left), `3` = the edge x = 0 (upper left). At dir 1 and 3 the footprint's w and h are swapped (a dom terminal at dir 1 is 3 × 8). Non-oriented buildings have `dir` 0. Round 5 · group 3: the **fuel farm** is oriented too (front = the truck lane on the side of the taxiway or apron it meets, the tanks behind), and `data/buildings.js` gives each connectable type `joins` (`front` / `back` / `any` of `air` | `apron` | `road`) — see spec/code.md, `sim/facing.js`. A saved building of an oriented type without `dir` is turned at load (`Facing.migrate`).

**Terminal buildings on their plot** (SPEC.md › Sizes, metres → tiles of 50 m, the long side along the airside edge): dom 2 × 1 / 4 × 1.6 / 8 × 3; intl 2.4 × 1.2 / 5 × 2.4 / 10 × 5 (with piers); lcc 2 × 1 / 4 × 1.4 / 8 × 2. A small or medium building stands in the middle of the plot's **landside** half; the rest of the plot is the **reserve** (a fenced lawn with a sign "Terminal grows here"). Growth adds halls and piers to the old building, towards the airside and to both ends.

## 2. Coordinates and scale

- Tile `(x, y)`, `0 ≤ x < W`, `0 ≤ y < H` (W, H by site, about 120). Map point `(u, v)` in tiles (fractional), `z` in px up.
- **Isometric projection at zoom 1:** `P(u, v, z) = [(u − v) · 32, (u + v) · 16 − z]` — a tile is a 64 × 32 px diamond. `constants.js` has `TILE_HW = 32`, `TILE_HH = 16`; `render/art.js` has its own `ART_HW = 32`, `ART_HH = 16` (the same numbers).
- **Heights are exaggerated ×2:** 1 m of height = `ART_Z_PER_M` = 1.4 px (a 20 m terminal roof is 28 px, a 40 m tower 56 px).
- **Map north** is the screen's up. A runway along x is laid on the screen from upper left to lower right.

## 3. The drawing API (track B → track C)

Every drawing works in world px at zoom 1 with **the footprint's top corner (tile point `(0, 0)`) at the context's origin**: `Art.P(u, v, z)` gives the canvas point. The renderer (`render/airport.js`) caches each look as an image per zoom bucket and scales it; a drawing therefore never animates, never reads the clock and is the same for the same options. A sprite stays inside `x ∈ [−h·32, w·32]`, `y ∈ [−height, (w + h)·16]`.

```js
// render/palette.js
PALETTES[country] = {
  grass, grass2, field: [c1, c2, c3], forestFloor, water, waterDeep, shore, rock, hill, mountain, snowCap,
  town, roadEdge, trees: ['pine', 'birch'],          // tree kinds of SceneryArt.tree, the first the most common
  houseWalls: [...], houseRoofs: [...], snowGround, lava? (is), concrete, asphalt
};

// render/art.js — primitives shared by the drawings (copied from city-builder/render/sprites.js and extended)
Art = { P, poly, flat, onLeft, onRight, box, gableU, gableV, cylinder, groundEllipse, shade, mix, windowsLeft, windowsRight, … };

// render/scenery.js
SceneryArt.tree(c, u, v, kind, scale, tone)            // 'pine' | 'birch' | 'spruce' | 'olive' | 'palm' | 'cypress' | 'shrub'
SceneryArt.forestTile(c, palette, variant)             // a whole tile of forest (variant 0..7)
SceneryArt.townTile(c, palette, variant, density)      // a tile of the town: houses in the country's style, density 0..1
SceneryArt.hillTile(c, palette, variant), SceneryArt.mountainTile(c, palette, variant, height)   // height 1..3
SceneryArt.tileHeight(kind, variant)                   // px above the ground the tile's drawing reaches

// render/structures.js — every building type of § 1 except runway, the tile layers, the stands and terminal
StructureArt.draw(c, type, o)        // o = { w, h, dir, palette, variant, stage, night }
StructureArt.height(type, o)         // px above the ground

// render/terminals.js
TerminalArt.draw(c, o)               // o = { kind, size, w, h, dir, palette, stage, from, night }
TerminalArt.height(o)

// art/landscapes.js — the country cards of New game
LandscapeArt.draw(canvas, country)   // fills the canvas (any size) with a small landscape of the country
```

- `stage`: `null` = built; a number `0..1` = under construction (below 1/3 a slab with machines, then walls rising with a crane, near 1 the full shape with the crane still there).
- `from` (terminals only): the size the terminal is growing from; its old building is drawn whole and the new parts by `stage`.
- `night`: lit windows and lamps (the renderer darkens the ground itself).
- `variant`: 0..7, small differences (colours, cars, trees round it), stable for a building.
- Country flags are files: `art/flag-se.svg`, `flag-no`, `flag-fi`, `flag-is`, `flag-es`, `flag-gr` (3:2 or the flag's own ratio, drawn simply), plus `flag-gb.svg`, `flag-ru.svg` for the language switcher (copied from `assets/`).

## 4. Load order

`index.html` (owned by track C) loads: `data/icons.js`, `core/icons.js`, `constants.js`, `data/*`, `core/*`, `sim/*`, `art/landscapes.js`, `render/palette.js`, `render/art.js`, `render/scenery.js`, `render/structures.js`, `render/terminals.js`, `render/iso.js`, `render/ground.js`, `render/surround.js`, `render/airport.js`, `render/map.js`, `ui/*`, `game.js` — each with `?v=N`.

## 5. Storage keys

All start with `skyHub.`: `skyHub.game.v1`, `skyHub.checkpoints.v1`, `skyHub.records.v1`, `skyHub.settings.v1`, `skyHub.difficulty`, `skyHub.sound`, `skyHub.lang`.

## 6. Session 2 — aircraft, vehicles, people, emblems, signs (art track → sim and render)

Data formats follow `arlanda-rising` (read its `data/aircraft.js`, `data/airlines.js`, `data/brands.js`): the sim track writes the data, the art track draws from it.

- **Aircraft types** (`data/aircraft.js`, `AIRCRAFT[id]`), ids fixed: `atr72`, `dh8d`, `e190`, `a220`, `a320`, `a321`, `b738`, `b38m`, `a330`, `b789`, `b77w`, `a359`, `a388`, `b748f`, `gl7t`, and (round 6 · group 6) the smaller freighters `atr72f`, `b738f`, `b763f`. Every entry has the drawing fields `span`, `length` (m), `engines` (`'jet'`/`'prop'`), `engineCount` (2/4), `mount` (`'wing'`/`'tail'`), `wing` (`'low'`/`'high'`), `tail` (`'low'`/`'t'`), `decks` (1/2), `cargo` (true for freighters: no windows); the sim adds its own fields.
- **Liveries** (`data/airlines.js`, `AIRLINES[id].livery`): one current livery per airline in arlanda-rising's livery format without `from`/`to`: `{ top, belly, line, line2, tail, titles, emblem }`, `emblem` as arlanda's emblem arrays (`['text', 'SAS', '#1f3f8f']` …).
- **Brand signs** (`data/brands.js`, `BRANDS[id]`): `sign: [background, text]`, `glyph` (one or two letters), `name`.

```js
// render/aircraft.js
AircraftArt.draw(c, type, livery, hdg, o)   // o = { night, scale }; origin = the aircraft's centre on the ground (z 0)
AircraftArt.shadow(c, type, hdg)            // the ground shadow alone (the renderer draws a plane in the air: shadow at z 0, plane raised by z)
AircraftArt.size(type)                      // { r } — half the bounding size in px, for the cache canvas
// render/vehicles.js
VehicleArt.draw(c, type, hdg, o)            // type: fuelTruck, bagTug, bagCart, pushTug, catering, stairs, paxBus, coach, car, taxi,
                                            // plough, sweeper, fireTruck, deicer, followMe, loader, gpu; o = { night, variant, load }
VehicleArt.jetbridge(c, o)                  // o = { length (tiles), hdg, extended 0..1, night }: from its rotunda at the origin
// render/people.js
PeopleArt.person(c, kind, variant, frame)   // kind: pax, business, tourist, child, worker (hi-vis vest), crew; frame 0..3 walking
// art/emblems.js, art/brands.js
EmblemArt.draw(c, emblem, x, y, size)       // a fin emblem or a card's logo from the livery's emblem array
BrandArt.sign(c, brand, x, y, w, h)         // a shop's sign from its descriptor
```

- **Heading** `hdg` in radians in map space: `0` = +x (along u), `π/2` = +y. All drawings at zoom 1 in world px, 1 tile = 50 m (an A320 is ≈ 0.75 tile long). The renderer caches aircraft per 32 headings and vehicles per 16 headings per zoom bucket, so a drawing is deterministic for its arguments.

Changed after the session 2 art track (its report): aircraft, vehicles and jet bridges use **1.0 px a metre of height** (`AIRCRAFT_Z_PER_M`, `VEHICLE_Z_PER_M`) — at 1.4 a fuselage looked inflated; buildings keep 1.4, people stay taller on purpose. An A320 is ≈ 27–34 px long at zoom 1 by heading. Extras beyond § 6: `AircraftArt.door(type)` (the front-left door, for the jet bridge's `z` and reach), `VehicleArt.size/dims/offset/bridgeSize/bridgeReach`, `EmblemArt.logo/drawOnFin/url`, `BrandArt.url`, `PeopleArt.BOX/KINDS`; optional livery fields `nose`, `engine`, `titleColor`, `winglet`, `wing`, `stab`. The sample tables of the 15 types, 17 liveries and 10 brands are in `tools/art-sheet-page.js` (`SpriteSheets`).

## 7. Session 2 — the roofless terminal and snow (art track → render)

```js
// render/terminals.js (added)
TerminalArt.interior(c, o)   // the plot with the roof off: o = { kind, size, w, h, dir, from, stage, night, snow,
                             //   counters: { installed, open }, lanes: { installed, open }, booths: { installed, open },
                             //   shops: [brandDescriptor | null, …] (one per shop place), lounge, playground }
TerminalArt.zones(o)         // where people stand, in tile coordinates of the plot (top corner = 0, 0), for the renderer's crowds:
                             // { kerb, checkin, checkinQueue, security, securityQueue, passport, passportQueue, airside,
                             //   gates: [{ u, v }…], claim, arrivals } — each a point { u, v } or a polygon [{ u, v }…]
```

- **Snow:** every drawing takes `o.snow` (0..1; `SceneryArt` tile functions take it as an extra last argument `{ snow }`): snow on the ground diamond, on roofs, on trees; `PALETTES[c].snowGround` is the ground's colour under full snow. Ground tiles drawn by the renderer use `Art.mix(ground, snowGround, snow)`.

## 8. Sessions 3–4 — portraits and the weather (art track → UI and render)

```js
// art/portraits.js
PortraitArt.draw(canvas, p)    // a head-and-shoulders portrait filling the canvas; p = { seed, gender: 'f'|'m', age (20–65),
                               //   skin, hair, hairColor, glasses, beard, outfit: 'suit'|'uniform'|'hivis'|'it'|'casual'|'firefighter',
                               //   mood: -1..1 } — any field missing is picked from the seed
PortraitArt.random(seed, country)   // a full descriptor with names-free looks typical of the country's people (varied)
// render/sky.js — drawn over the map, in screen px, every frame (keep it cheap)
Sky.draw(c, w, h, o)           // o = { t (s), hour (0–24), snow, rain, fog, wind (0..1 each), windDir (rad, screen),
                               //   storm, heat, ash (0..1), aurora (0..1), zoom, camX, camY (to drift particles with the map) }
Sky.light(hour, month, lat)    // { tint: css colour, alpha, night: 0..1 } — the day/night/twilight tint, long light summer nights in the north
```

Notes from the portraits and weather track: `skin` is an index 0..7 or a `#rrggbb`; hair styles are `PortraitArt.STYLES`; `PortraitArt.canvas(p, size)` caches; `Sky.light`'s `month` is 0..11 (fractions allowed) in solar time; `camX`/`camY` are the camera's scroll in screen px; `windDir` is the screen direction the wind blows towards; `Sky.draw` takes `o.night` from `Sky.light().night`; extras `Sky.shade(c, w, h, L)`, `Sky.flash(t, storm)`, `Sky.sunElevation`. Draw order: the map, `Sky.shade`, the lamps (by `L.night`), `Sky.draw`. A realistic mix costs ≈ 1.5–2.5 ms a frame in headless Chrome.

## 9. Playtest round 4 — what the shared data gained (2026-12-11)

No id and no drawing signature changed; these are fields and values the sim, the UI and the tools now read.

- **`data/airlines.js`:** 89 airlines, all real (`national` 6, `regional` 14, `network` 16, `lcc` 14, `charter` 10, `longhaul` 16, `cargo` 7, `business` 6; round 5 · group 1 removed the six invented ones — there is no `fictional` field any more and an invented airline is never added). New optional field: `share` (× its kind's `AIRLINE_KINDS[kind].share` among the offers). `AIRLINES_RETIRED` = `{ oldId: realId }` for the six removed ids (`vattern` → `bra`, `solvind` → `novair`, `nordfjell` → `wideroe`, `saimaa` and `revontuli` → `norra`, `thalassa` → `olympic`): `sim/state.js` `retireAirlines` (in `migrateGame`) gives an old save's entry to that airline (dropped if it flies already), clears the offer and the declined mark and re-labels the flights of the played day. A flight-number prefix (`code`) is unique, except that a home airline's long-haul or domestic arm (`finnairLong`, `iberiaLong`, `icelandairDom`, `sasLong`) keeps its airline's own prefix; `Schedule` never gives two flights of one prefix the same number in a day. The liveries follow § 6.
- **`data/countries.js`:** `first: 'easy' | 'tough'` — the New game card's badge ("Good for a first game" / "A tougher start"); absent = none. **`data/sites.js`:** `early2: true` (in `SITE_VARIANTS['is.capital']`) opens the second runway at `RUNWAY2_RANK_TIGHT` like `tight`, without changing the map; `hard: true` is shown as the "Tricky map" badge.
- **`data/buildings.js`:** the bulldozer's drag is `'rect'` (was `'line'`). **`constants.js`:** `MINIMAL_AIRPORT` (the tools and tiles of the smallest working airport: what `startLoan` prices; `tools/minimal-airport.js` builds the same), `DIFFICULTY[d].loanYears`, `MOVE_SHARE` 0 and `MOVE_BUSY_STATES` (flight states of § `f.st` that block moving a runway or terminal).
- **Events:** `weather` has a kind `'wind'` (a crosswind that closes a runway); `cantBuild` carries `short`; `debtWarning` carries `kind` (SPEC.md › Loans and bankruptcy).
- **Shop and café brands** (`data/brands.js`) are a separate track's: read the count and the format there.

### The second pass of round 4 — what the shared data gained

Again no id and no drawing signature changed; fields, one emblem family and a few game-state fields.

- **`data/airlines.js`:** every `AIRLINE_KINDS[k]` has a one-word `tag` (National, Regional, Network, Low-cost, Charter, Long-haul, Cargo, Business); `Airlines.label(id)` adds it after the name when another airline carries the same `name` (`sas`/`sasLong`, `finnair`/`finnairLong`, `iberia`/`iberiaLong`, `icelandair`/`icelandairDom`: "Iberia · Long-haul"). The 95 liveries are told apart by `tools/livery-check.js` (a company's own arms may share one; at most `MAX_WHITE_TAILS` = 8 white fins).
- **`art/emblems.js`:** five new emblem kinds in a livery's `emblem` array: `['sun', colour]`, `['star', colour]`, `['wave', colour]`, `['chevron', colour]`, `['peak', colour]`; `['circle', disc, '', '']` is a plain disc. `EmblemArt.logo(c, livery, x, y, size)` draws a card's logo straight on a canvas (the Airlines screen's lists).
- **`data/brands.js`:** the optional `short` (the sign's name, at most `BRAND_SHORT_MAX` = 11 letters, required for a longer `name`; `art/brands.js` writes `short || name`); the signs of one country's brands are told apart (`tools/brands-check.js`). A shop place's size is `kiosk` / `unit` / `big` — never a kind.
- **`game` (saves):** `stats.shortHist` (the last 12 nights' bottleneck lines `[res, term]`) and `stats.paxYearLog` (the last 7 months' `paxYear`); both are made lazily, an older save has neither. Round 5 · group 2: `stats.fuelLog` (the last 12 months of fuel: `{ own, lost, noFarm, missed, missedNoFarm }`, per month) and `stats.shopFree` (the share of the shops' free time, last played day); same rule, made lazily.
- **Events:** `cantBuild` is `{ tool, reason, detail, short }` — `reason` the plain refusal text, `detail` the same with its tile count; `Actions.move` returns `moveWarnings`.
- **`constants.js`:** the new numbers are `INVEST_SHORT_MONTHS`, `INVEST_SHORT_HISTORY`, `INVEST_BLOCKED`, `INVEST_SHOPS_SHARE`, `INVEST_FULL_SHARE`, `INVEST_EARN_SHARE`, `INVEST_EARN_FLOOR`, `INVEST_RAMP`, `LOAN_ZONE_FROM`, `LOAN_ZONE_K`, `DEBT_GRACE_ROOM`, `RANK_ETA_YEAR_MIN`, `RANK_ETA_WINDOW`, `RANK_ETA_LOG`, `WHO_NOW_ORDER`, `AL_FILTER_MIN`, `BRAND_SHORT_MAX`, `HINT_RULES_MS`; changed: `WHO_NOW_NAMES` 8 → 6, `RANK_ETA_GROWTH_MAX` 1.05 → 1.08, `CONFIRM_KEEP` 15 → 10 M. `PACE_WHY` gained `night`, `start` and `holdTouch`.
