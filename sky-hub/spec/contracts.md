# Sky Hub — the contracts

Part of [SPEC.md](../SPEC.md), written by the integrator ([plan.md](plan.md)). What parallel tracks share: ids, coordinates, footprints, the drawing API. **Frozen for a session**: a track that finds a contract wrong works around it with a `// CONTRACT:` note and says so in its report; the integrator changes this file between sessions. How the code is built (the state's shape, the sim's functions) is in [code.md](code.md), written by the sim track.

## 1. Ids

- **Countries:** `se` Sweden, `no` Norway, `fi` Finland, `is` Iceland, `es` Spain, `gr` Greece.
- **Sites:** `capital`, `coast`, `island`, `valley`, `north` (which country has which: SPEC.md › Страны).
- **Terminal kinds:** `dom` (domestic), `intl` (international), `lcc` (low-cost); **sizes** `0` small, `1` medium, `2` large.
- **Building types** (`data/buildings.js` keys; the art draws each):

| Type | What | Footprint, tiles (w × h at dir 0) | Oriented | Tall (not in an approach zone) |
|---|---|---|---|---|
| `runway` | a runway, `len` 1800 / 2500 / 3300 m = 36 / 50 / 66 tiles × 1 tile; drawn by `render/airport.js`, not a sprite | len × 1 | axis x or y | — |
| `taxiway`, `apron`, `road`, `fence` | tile layers, drawn by `render/airport.js` | 1 × 1 | — | — |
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

A tile is **50 m**. "Oriented" buildings have `dir` 0–3 = the side their front faces (a terminal: its **airside**; the landside is the opposite side): `0` = the edge y = 0 (upper right on screen), `1` = the edge x = w (lower right), `2` = the edge y = h (lower left), `3` = the edge x = 0 (upper left). At dir 1 and 3 the footprint's w and h are swapped (a dom terminal at dir 1 is 3 × 8). Non-oriented buildings have `dir` 0.

**Terminal buildings on their plot** (SPEC.md › Размеры, metres → tiles of 50 m, the long side along the airside edge): dom 2 × 1 / 4 × 1.6 / 8 × 3; intl 2.4 × 1.2 / 5 × 2.4 / 10 × 5 (with piers); lcc 2 × 1 / 4 × 1.4 / 8 × 2. A small or medium building stands in the middle of the plot's **landside** half; the rest of the plot is the **reserve** (a fenced lawn with a sign "Terminal grows here"). Growth adds halls and piers to the old building, towards the airside and to both ends.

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

`index.html` (owned by track C) loads: `data/icons.js`, `core/icons.js`, `constants.js`, `data/*`, `core/*`, `sim/*`, `art/landscapes.js`, `render/palette.js`, `render/art.js`, `render/scenery.js`, `render/structures.js`, `render/terminals.js`, `render/iso.js`, `render/ground.js`, `render/airport.js`, `render/map.js`, `ui/*`, `game.js` — each with `?v=N`.

## 5. Storage keys

All start with `skyHub.`: `skyHub.game.v1`, `skyHub.checkpoints.v1`, `skyHub.records.v1`, `skyHub.settings.v1`, `skyHub.difficulty`, `skyHub.sound`, `skyHub.lang`.
