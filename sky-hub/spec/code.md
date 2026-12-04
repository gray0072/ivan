# Sky Hub — the code as built

Part of [SPEC.md](../SPEC.md), written by the sim track ([plan.md](plan.md)). How the logic is built: the files and their globals, the state's shape, each sim module's functions, the events, the tools, and recipes that put the game into a state. The shared ids, footprints and coordinates are in [contracts.md](contracts.md). Session 1 · track A wrote it; whoever changes the sim updates it in the same change.

## Files and globals

Plain scripts, loaded in this order (contracts § 4); every top-level name below is a global shared by all the scripts of the page (and of one Node `vm` context). Nothing in these files touches the DOM, draws or plays a sound (`core/i18n.js` skips its DOM parts when there is no `document`), so all of it runs in Node.

| File | Globals |
|---|---|
| `constants.js` | every tuning number in sections (map, time, money, building, difficulty, save & settings, render & ui — the last one empty, for track C); `MIO` = 1 000 000; the enums `T_*` (terrain), `L_*` (tile layers), `TERRAIN_NAMES`, `LAYER_NAMES`, `MONTH_NAMES` |
| `data/countries.js` | `COUNTRY_ORDER`, `COUNTRIES` |
| `data/sites.js` | `SITE_ORDER`, `SITES`, `SITE_VARIANTS` |
| `data/names.js` | `AIRPORT_NAMES`, `CODE_LETTERS` |
| `data/buildings.js` | `BUILD_TABS`, `BUILDINGS`, `BUILD_TOOLS` |
| `data/terminals.js` | `TERMINAL_KIND_ORDER`, `TERMINAL_KINDS`, `TERMINAL_SIZE_NAMES`, `TERMINALS` |
| `data/ranks.js` | `RANKS` |
| `core/utils.js` | `clamp`, `lerp`, `smoothstep`, `seededRandom`, `hashString`, `hash2`, `distToRect`, `b64encode`, `b64decode`, `packBytes`, `unpackBytes` |
| `core/events.js` | `GameEvents` (`on`, `off`, `emit`, `clear`) |
| `core/i18n.js` | `LANGS`, `LANG_KEY`, `LANG_FLAGS`, `NBSP`, `I18N` (`load`, `set`, `get`, `onChange`, `applyDom`, `buildPickers`), `tr`, `MONEY_UNITS`, `fmtNum`, `fmtMoney` |
| `core/storage.js` | `STORE_KEYS`, `GAME_ARRAYS`, `Store` |
| `core/settings.js` | `Settings` |
| `sim/state.js` | `game`, `run`, `idx`, `inMap`, `siteDef`, `countryDef`, `curSite`, `diff`, `priceMul`, `landPrice`, `bDef`, `terminalDef`, `bName`, `buildingAt`, `nextId`, `footprint`, `eachTile`, `reindex`, `newGame`, `setGame`, `mapChanged` |
| `sim/mapgen.js` | `generateMap`, `suggestName`, `suggestCode`, and its helpers `valueNoise`, `noiseField`, `quantileAbove`, `distanceField`, `summedArea`, `frameRect`, `frameTile`, `frameLocal`, `findPath`, `DIR4` |
| `sim/placement.js` | `TOOL_BY_ID`, `SIDE_STEP`, `placeCheck`, `checkBuilding`, `checkTerminal`, `checkRunway`, `checkTiles`, `expandCheck`, `extendCheck`, `upgradeCheck`, `isContactStand`, `buildingWarnings`, `needsWarnings`, `lineTiles`, `rectTiles`, `runwayZones`, `runwayNoise`, `sideTiles`, `ringTiles`, `terminalBuildingRect`, `updateZones`, `updateLinks`, `crosswindShare`, `noiseHouses`, `lockedReason`, `groundCheck`, `placeResult`, `floodFill`, `tileStep`, `extrasWarnings` |
| `sim/construction.js` | `Construction`, `terminalCapacity`, `fireCategory` |
| `sim/finance.js` | `Finance` |
| `sim/calendar.js` | `Calendar` |
| `sim/month.js` | `Month` |
| `sim/actions.js` | `Actions`, and its helpers `addBuilding`, `removeBuilding`, `levelTile`, `prepareGround`, `prepareRunwayGround` (only Actions call them) |
| `sim/cheats.js` | `Cheats` |

## The state

`game` is everything that is saved; `run` is rebuilt from it (`reindex()`, called by `newGame` and `setGame`) plus what lives only while the page is open. Every sim file reads and changes them; render/ and ui/ only read them and call `Actions` to change anything.

```js
game = {
  v, country, site, seed, difficulty, name, code,      // ids of contracts § 1; difficulty 'easy' | 'medium' | 'hard'
  W, H,                                                 // the map in tiles (by site: 120 × 120, island 104 × 104, valley 150 × 80)
  terrain: Uint8Array(W·H),   // T_GRASS 0, T_FIELD 1, T_FOREST 2, T_WATER 3 (sea, lakes, rivers), T_SHORE 4 (sand),
                              // T_HILL 5, T_MOUNTAIN 6, T_TOWN 7, T_ROCK 8 (Iceland's lava; draw with palette.lava)
  elev:    Uint8Array(W·H),   // 0 flat; hills 1; mountains 1..3 (SceneryArt.mountainTile's height)
  dens:    Uint8Array(W·H),   // a town tile's house density 0..100 (SceneryArt.townTile's density = dens / 100)
  owned:   Uint8Array(W·H),   // 1 = the airport's land (the start plot, then what is bought)
  layer:   Uint8Array(W·H),   // L_NONE 0, L_TAXIWAY 1, L_APRON 2, L_ROAD 3, L_FENCE 4, L_HIGHWAY 5 (comes with the map; on a
                              // water tile it is a bridge)
  towns: [{ x, y, r, main }],                          // centres and radii; the highway goes to the main one
  plot: { x, y, w, h, axis, pw, ph, frame },           // the start plot (map rect), its runway axis, its local frame (below)
  wind: { rose: [8], main },                           // from N, NE, E, SE, S, SW, W, NW; shares summing to 1
  money, month, clock, phase,                          // month: played months since the start (0 = March, year 1);
                                                       // clock: minutes into the day (DAY_START 300 … DAY_END 1410);
                                                       // phase 'day' | 'night'
  rank, paxYear, cheated,                              // rank 1..6 (RANKS); paxYear from session 2; cheated: no records
  buildings: [b], nextId,
  finance: { cur: { in: {}, out: {} }, history: [{ month, in, out, income, spent, money }] }
}

b = {                       // a building, a runway, a stand or a terminal plot (paved tiles are game.layer, not buildings)
  id, type,                 // type: a key of BUILDINGS (contracts § 1)
  x, y, w, h,               // its footprint on the map, top corner + size (an oriented one's w and h already swapped by dir)
  dir,                      // 0..3, the side its front faces (contracts § 1; a terminal: its airside); 0 when not oriented
  variant,                  // 0..7, stable (for the drawings)
  value,                    // what it cost with its expansions and upgrades (not the clearing or embankment): upkeep and refunds
  build,                    // null = built; { nights, left } under construction; + { from } a terminal growing from that size;
                            // + { fromLen, fromX, fromY } a runway being lengthened (its old part works and is drawn whole)
  up,                       // bought upgrades: { lights: 1, ils: 1, trucks: 3, ploughs: 2, bridge: 1 }
  axis, len,                // a runway: 'x' | 'y', 1800 | 2500 | 3300 (tiles: RUNWAY_TILES[len] along the axis × 1)
  kind, size                // a terminal: 'dom' | 'intl' | 'lcc', 0 | 1 | 2 (while growing, size is the new size)
}

run = {
  W, H, speed,              // speed: index into SPEEDS (⏸ ½ 1 2 4), SPEED_DEFAULT = 2
  pace,                     // 'busy' | 'idle' | 'empty' (HOUR_SECONDS); session 1 is always 'empty'
  nightLeft,                // real seconds (at 1×) the night still shows; 0 by day
  occ: Int32Array,          // the building id on each tile (a terminal covers its whole plot, reserve included)
  byId: Map,
  strip, approach: Uint8Array,       // how many runways' safety strips / approach zones cover each tile
  taxiLinked, roadLinked: Uint8Array,// taxiway/apron tiles linked to a runway; road tiles linked to the highway (and the highway)
  noise: Float32Array,      // 0..1, the runways' noise footprints
  zonesDirty, linksDirty    // set by every change; read the arrays above only after updateLinks() (it updates the zones too)
}
```

**The start plot's frame.** `game.plot.frame = { ox, oy, ax, ay, bx, by }`: the local tile (a, b) is the map tile (ox + a·ax + b·bx, oy + a·ay + b·by). `a` runs along the plot (0 … pw − 1), `b` across it: b = 0 is the runway's side, b = ph − 1 the landside, b = ph the highway. `tools/minimal-airport.js` lays the airport out in it.

## The sim, module by module

**state.js** — `newGame({ country, site, seed, difficulty, name, code })` makes the map (`generateMap`), the start money (`DIFFICULTY[d].budget` × the country's `price`), emits `newGame` and returns `game`. `setGame(g)` takes a loaded game. `priceMul()` = country `price` × site `buildMul` (every price is × this); `landPrice(x, y)`; `footprint(type, { dir, kind, len, axis })` → `{ w, h }`; `bName(b)` → the English name (pass it through `tr`); `buildingAt(x, y)`; `curSite()` (the site with the country's variant), `countryDef()`, `diff()`.

**mapgen.js** — `generateMap(country, site, seed)` → `{ W, H, terrain, elev, dens, owned, layer, towns, plot, wind }` without touching `game` (the New game previews can call it freely; ~60–150 ms a map). The same three arguments always give the same map. `suggestName(country, site, seed)`, `suggestCode(name, country)` → "NRV".

**placement.js** — `placeCheck(toolId, o)` for every tool of `BUILD_TOOLS` → `{ ok, cost, reason, warnings, tiles, skipped, fp, steps?, zones? }`:

| Tool | o | Notes |
|---|---|---|
| `runway1800` / `2500` / `3300` | `{ x, y, axis }` the centre tile | `fp` its footprint, `zones` `{ tiles, strip, approach }` as [x, y] lists (they may run off the map) for the ghost |
| `terminalDom` / `Intl` / `Lcc` | `{ x, y, dir }` the plot's top corner | the whole plot (contracts § 1) |
| a building or a stand | `{ x, y, dir }` its top corner | dir only for oriented types |
| `taxiway`, `road`, `fence`, `bulldoze` (drag `line`) | `{ x0, y0, x1, y1 }` | an L from the first tile, the longer side first (`lineTiles`) |
| `apron`, `buyLand`, `buyHouses` (drag `rect`) | `{ x0, y0, x1, y1 }` | a rectangle (`rectTiles`) |

`reason` and `warnings` are short texts already through `tr()`: "Not your land", "Can't build on water", "Mountains", "Hills", "In the town", "The highway is here", "Outside the map", "Something is already here", "Runway safety strip: nothing may stand here", "Approach zone: nothing tall here", "Locked: rank N", "Only in countries with snow", "Not enough money", "Stands go on the apron", "Three runways at most", "In the valley a runway runs only along it", "Only houses in a noise footprint", "Nothing to remove here"; warnings "Not connected to a runway", "No road", "The road does not reach the highway", "No apron on the airside", "No apron next to it", "Clearing the ground: N", "Embankment over water: N", "Money for k of n tiles", "Crosswind on N % of days", "Hills under the approach: fewer landings an hour", "Houses in its noise: about N". A line or rectangle's `steps` are the tiles it changes in order (built as far as the money goes), `skipped` the tiles it cannot ([x, y, reason]: draw them red), `tiles` = the steps' tiles.

The rules: everything stands on owned land, never on the town, mountains, hills or the highway; water takes only paving (runway, taxiway, apron, road) on an embankment (`FILL_PRICE` a tile); forest and lava rock are cleared at a cost. A runway's own tiles and its safety strip (±`RUNWAY_STRIP` tiles beside it) must be owned; nothing but taxiways and aprons may stand in a strip; nothing tall (`tall` types and terminals) in an approach zone (`APPROACH_LEN` tiles beyond each end, 5 wide). Stands go on apron tiles only. A terminal's plot is occupied whole from the start, so its reserve stays free.

Also: `buildingWarnings(b)` (the card's warnings; a runway's: no tower, no fire station, crosswind, hills under the approach), `expandCheck(b)` → `{ ok, cost, reason, to, nights }`, `extendCheck(b, len, opts)` → the best fit `{ ok, cost, reason, start, fp, zones, nights }` (one end or both; `opts.ignoreLand` to see where land would be needed), `upgradeCheck(b, key)` → `{ ok, cost, reason, level, max }`, `isContactStand(b)`, `terminalBuildingRect(b, size)` → the building on the plot in tiles from the plot's corner, `crosswindShare(axis)`, `noiseHouses()` → `{ tiles, houses }`, `updateLinks()` before reading `run.strip / approach / noise / taxiLinked / roadLinked`.

**construction.js** — `Construction.stage(b, dayFrac)` → null when built, else 0..1 (contracts § 3; pass `Month.dayFraction()` to move it on through the day), `nightsLeft(b)`, `list()` (everything under construction), `working(b)`, `finishAll()`; `terminalCapacity(b)` (passengers an hour: 0 before it opens, half the old size's while growing), `fireCategory()`. Nights: small terminal 2, medium 4, large 6; runway 2 / 3 / 4 by length; the rest in `BUILDINGS[type].nights` (0 = at once).

**finance.js** — `Finance.spend(kind, n)`, `earn(kind, n)` (both emit `money`), `monthly()` → `{ upkeep, wages, staff, total, lines: { type: { count, upkeep, wages } } }` (what the airport costs a month now), `staff(b)`, `upkeep(b)`, `closeMonth()` (the night). Kinds out: `build`, `land`, `upkeep`, `wages`; in: `refund`, `cheat`.

**calendar.js** — `Calendar.of(month)` → `{ m, year }` (m 0 = January), `label(month)` → "May · year 3" (HUD), `monthName`, `season` ('winter' | 'spring' | 'summer' | 'autumn'), `winter`, `seasonDemand`, `climate(month)` → `{ temp, snow, fog, wind, light }`, `clock(min)` → "06:30".

**month.js** — `Month.update(dt)` from the main loop with real seconds; `setSpeed(i)`, `speed()`, `pace()`, `dayFraction()`, `night()` → the report, `dawn()`, `skip()` (a whole month at once). A game hour takes `HOUR_SECONDS[pace]` real seconds at 1×; the day runs 05:00–23:30; then the night: the month's books close (upkeep and wages of what worked), construction moves one night on, the month advances, and the night shows for `NIGHT_SECONDS` before the dawn.

**actions.js** — the only entry the UI calls for a change; every call returns `{ ok, reason, cost, … }` and emits an event (on failure `cantBuild`):
`Actions.place(toolId, o)` (any tool; drag tools go to `tiles`) → `{ ok, b, cost, warnings }`; `Actions.tiles(toolId, x0, y0, x1, y1)` (also `line` / `rect`) → `{ ok, count, cost, refund }`; `Actions.demolish(id)` → `{ ok, refund }` (`DEMOLISH_REFUND` of its value); `Actions.expand(id)`; `Actions.extendRunway(id, len)`; `Actions.upgrade(id, key)`.

**cheats.js** — `Cheats.byKey(e)` (a keydown; Shift+M, Shift+1…6, Shift+N, Shift+B by `e.code`) → the banner's text or null; also `money()`, `rank(n)`, `skipMonth()`, `finishAll()`. Each marks `game.cheated` and emits `cheat` { text }.

**core/storage.js** — `Store.saveGame(game)` (save every few seconds and on `visibilitychange` / `pagehide`), `Store.loadGame()` → a game or null (missing, broken, another `SAVE_VERSION`), `hasGame()`, `clearGame()`, `checkpoints()` / `setCheckpoints(list)`, `records()` / `setRecords(r)`, `get/set/remove/getJSON/setJSON` for the keys of contracts § 5 (`STORE_KEYS`). A save is 6–11 k characters. **core/settings.js** — `Settings.load()`, `get(k)`, `set(k, v)` (`skyHub.settings.v1`, defaults `SETTINGS_DEFAULTS`), `difficulty()` / `setDifficulty(d)`, `sound()` / `setSound(on)`, `lang()` / `setLang(l)`.

**core/i18n.js** — `tr('English text', { params })`; until `data/lang-ru.js` (`TEXT_RU`) and `data/lang-sv.js` (`TEXT_SV`) exist (session 5) every language shows English. `fmtMoney(v)`: `4 700`, `35 k`, `1.5 M`, `120 M` (ru `35 тыс.`, `120 млн`; sv `35 tn`, `120 mn`), with no-break spaces. Texts from `data/` tables (building, country, site, rank names, `gives`, pros and cons) are English and passed to `tr()` by the UI.

## Numbers chosen in session 1 that SPEC.md does not give

- The start budget is `DIFFICULTY[d].budget` × the country's price level (Norway and Iceland 360 M at Medium, Spain 240 M, Greece 225 M), so a country's prices and its budget go together; the minimal airport costs 228 M at level 1 (Sweden, Finland), 274 M in Norway and Iceland, 301 M on Iceland's island (`buildMul` 1.1). On Hard (225 M at level 1) it does not fit: the player needs the loan of session 4 (SPEC's "a low-cost terminal instead" cannot help: it opens at rank 2).
- Per tile of 50 m, at price level 1: road 0.3 M, fence 0.05 M, bulldozer 0.05 M, forest clearing 0.2 M, lava rock 0.1 M, embankment over water 6 M; land: capital 1.2 M, coast 0.8 M, island 0.6 M, valley 0.5 M, north 0.15 M (water half).
- Nights: runway 2 / 3 / 4 by length, towers 1 / 3, fire station, fuel farm, depot, de-icing pad, baggage hall 1, sorting system 3, cargo 4, hotel 4, offices 3, multi-storey car park 3, railway station 8; stands, paving, the car park and the bus stop at once.
- Staff: runway 4, small tower 6, large 18, fire station 12 (+3 a truck), car park 1; upkeep 2–5 % of the value a year by type; paving 3 %.
- Lengthening a runway costs the price difference + `EXPAND_EXTRA`, like a terminal's growth.

## Events

| Event | Data | When |
|---|---|---|
| `newGame` | `{ game }` | `newGame` |
| `loaded` | `{ game }` | `setGame` |
| `mapChanged` | `{ x0, y0, x1, y1 }` | terrain, a layer, ownership or a footprint changed in that rectangle (redraw the ground there) |
| `placed` | `{ b, cost, nights, tool }` | a building, runway or terminal placed (under construction when nights > 0) |
| `completed` | `{ b, kind: 'new' \| 'expand' \| 'extend' }` | finished (at once for nights 0, else at a night or by Shift+B) |
| `lineBuilt` | `{ tool, count, cost, short }` | taxiway, apron, road or fence tiles laid (`short`: the money ran out) |
| `landBought` / `housesBought` | `{ tool, count, cost, short }` | |
| `bulldozed` | `{ tool, count, cost, short, refund }` | |
| `demolished` | `{ b, refund }` | from the card or the bulldozer |
| `expandStarted` | `{ b, from, to, cost, nights }` | a terminal starts growing |
| `runwayExtendStarted` | `{ b, from, to, cost, nights }` | from and to in metres |
| `upgraded` | `{ b, key, level, cost }` | |
| `cantBuild` | `{ tool, reason }` | any action refused |
| `money` | `{ money, delta, kind }` | every payment and income |
| `night` | `{ report }` | report = `{ month, label, next, completed: [{ id, type, name }], building: [{ id, type, name, left }], upkeep, wages, spent, income, out, in, money, change }` |
| `dawn` | `{ month, label }` | the next played day begins |
| `speed` | `{ speed }` | `Month.setSpeed` |
| `rank` | `{ rank, from, cheat }` | a new rank (session 1: only the cheat) |
| `cheat` | `{ text }` | any cheat: show the banner |

## The tools (Node, no browser)

- `tools/sim-files.js` — the sim's files in load order and `load({ minimal, quota, overrides })` → a `vm` context with an in-memory localStorage; `ctx.run('game.money')`.
- `tools/minimal-airport.js` — `MinimalAirport.plan()` / `build()` → `{ ok, cost, built, failed, warnings }`: a 1 800 m runway, a taxiway, an apron with 3 C stands, a small domestic terminal, a small tower, a fire station, the road from the highway, a car park on a fresh start plot (228 M at the price level 1). A plain script: load it with `{ minimal: true }` in Node, or in the browser by a `<script>` tag / the console.
- `node sky-hub/tools/mapgen-check.js [--seeds N] [--only se.capital] [--svg [--seed N]]` — every country × site × 50 seeds: the map is sane, the minimal airport fits in the Medium budget with no warning, a 2 500 m runway fits after buying land (not required on an island or in a valley: reported), determinism; `--svg` writes `docs/maps/<country>-<site>.svg`, a plan from above with a 10-tile grid. Run after changing the generator, the sites, the countries' land or the placement rules.
- `node sky-hub/tools/placement-check.js` — 138 assertions over the rules, the reasons, lines and rectangles, warnings, nights, growth, lengthening, demolishing, upgrades, upkeep, the clock, cheats, settings and a save → load round trip. Run after any change in sim/, core/ or the numbers.

## Recipes (the browser console, or `ctx.run` in Node)

```js
// a new game in a country and site (any seed), medium
newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });

// a minimal airport built and opened (needs tools/minimal-airport.js loaded: in the browser
// `var s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s);`)
MinimalAirport.build(); Construction.finishAll();

// a terminal mid-growth (small → medium, 2 of 4 nights left)
Cheats.rank(3); game.money += 1000 * MIO;
const t = game.buildings.find((b) => b.type === 'terminal'); Actions.expand(t.id); Month.skip(); Month.skip();

// the runway lengthened to 2 500 m (buying the land it needs first)
if (game.rank < 2) Cheats.rank(2); game.money += 1000 * MIO;
const r = game.buildings.find((b) => b.type === 'runway'), c = extendCheck(r, 2500, { ignoreLand: true });
for (const [x, y] of c.zones.tiles.concat(c.zones.strip)) if (!game.owned[idx(x, y)]) Actions.tiles('buyLand', x, y, x, y);
Actions.extendRunway(r.id, 2500);

// a year later, everything finished
for (let k = 0; k < 12; k++) Month.skip();

// the noise view's numbers
updateLinks(); noiseHouses();

// save, reload, continue
Store.saveGame(game); setGame(Store.loadGame());
```

## The map and the UI (session 1 · C)

Files: `render/iso.js` (`Iso`: the camera, screen ↔ map), `render/ground.js` (the terrain in cached chunks per zoom bucket), `render/airport.js` (runways with markings, taxiways, aprons, stands, roads, fences; B's sprites cached per zoom bucket in depth order), `render/map.js` (the frame: ground, airport, ghost, lines, zones, noise mode, the night tint), `ui/screens.js` (start, pause, confirm), `ui/newgame.js` (the four steps), `ui/hud.js`, `ui/buildbar.js`, `ui/placing.js` (the ghost, the drags, the touch ✔ / ⟳ / ✖), `ui/cards.js` (the building card), `ui/sounds.js`; `game.js` wires them.

Recipes (the browser console):
- Start a game: `newGame({country:'se', site:'capital', seed:1, difficulty:'medium', name:'X', code:'XXX'}); preview=false; showGame(); startPlaying()`
- The minimal airport: load `tools/minimal-airport.js`, then `MinimalAirport.build(); Construction.finishAll()`
- Camera: `Iso.centerOn(u, v, zoom)`, `focusCamera()`, `Iso.zoomAt(f, x, y)`
- Time: `Month.night()`, `Month.dawn()`, `Month.setSpeed(0..4)`
- UI: `BuildBar.pick('terminalDom')`, `Placing.rotate()`, `Cards.open(game.buildings[0])`, `toggleNoise()`, `pauseGame()`, `resume()`, `toMenu()`, `setSound(false)`
- Screenshots: `SHOTS=desktop|phone|portrait node --experimental-websocket tools/cdp.js sky-hub/tools/shots.js <out-dir> --limit 400` (start, the New game steps, a minimal airport built through the UI, a card, noise, night, the whole map, the pause).

Known gaps after session 1: no snowy ground (the scenery tiles draw their own green ground), no fire-cover zone data, records are a placeholder, runway designators assume one runway per direction (no L/R), texts are English until the RU/SV tables (session 5).
