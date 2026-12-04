# Sky Hub — the code as built

Part of [SPEC.md](../SPEC.md), written by the sim track ([plan.md](plan.md)). How the logic is built: the files and their globals, the state's shape, each sim module's functions, the events, the tools, and recipes that put the game into a state. The shared ids, footprints and coordinates are in [contracts.md](contracts.md). Session 1 · track A wrote it, session 2 · track A added the played day; whoever changes the sim updates it in the same change.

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
| `data/aircraft.js` | `AIRCRAFT` (session 2: the 15 types of contracts § 6 with `mtow`, `seats`, `freight`, `turn`, `code`, `fire`, `runway`, `src`, `check`) |
| `data/airlines.js` | `AIRLINE_KINDS`, `AIRLINES` (real airlines: `name`, `code`, `kind`, `home`, `intlHome`, `countries`, `types`, `temper`, `livery`, `src`, `check`) |
| `data/brands.js` | `BRAND_PLACE_SIZES`, `BRANDS` (real shop and café chains: `name`, `kind`, `size`, `rent`, `spend`, `fit`, `countries`, `sign`, `glyph`, `check`) |
| `data/domains.js` | `DOMAINS` (the services' ladder; level 0 by hand, 1–3 stubs for session 3), `TASK_DOMAIN` |
| `core/utils.js` | `clamp`, `lerp`, `smoothstep`, `seededRandom`, `hashString`, `hash2`, `distToRect`, `b64encode`, `b64decode`, `packBytes`, `unpackBytes` |
| `core/events.js` | `GameEvents` (`on`, `off`, `emit`, `clear`) |
| `core/i18n.js` | `LANGS`, `LANG_KEY`, `LANG_FLAGS`, `NBSP`, `I18N` (`load`, `set`, `get`, `onChange`, `applyDom`, `buildPickers`), `tr`, `MONEY_UNITS`, `fmtNum`, `fmtMoney` |
| `core/storage.js` | `STORE_KEYS`, `GAME_ARRAYS`, `Store` |
| `core/settings.js` | `Settings` |
| `sim/state.js` | `game`, `run`, `idx`, `inMap`, `siteDef`, `countryDef`, `curSite`, `diff`, `priceMul`, `landPrice`, `bDef`, `terminalDef`, `bName`, `buildingAt`, `nextId`, `footprint`, `eachTile`, `reindex`, `migrateGame`, `newGame`, `setGame`, `mapChanged` |
| `sim/mapgen.js` | `generateMap`, `suggestName`, `suggestCode`, and its helpers `valueNoise`, `noiseField`, `quantileAbove`, `distanceField`, `summedArea`, `frameRect`, `frameTile`, `frameLocal`, `findPath`, `DIR4` |
| `sim/placement.js` | `TOOL_BY_ID`, `SIDE_STEP`, `placeCheck`, `checkBuilding`, `checkTerminal`, `checkRunway`, `checkTiles`, `expandCheck`, `extendCheck`, `upgradeCheck`, `isContactStand`, `buildingWarnings`, `needsWarnings`, `lineTiles`, `rectTiles`, `runwayZones`, `runwayNoise`, `sideTiles`, `ringTiles`, `terminalBuildingRect`, `updateZones`, `updateLinks`, `crosswindShare`, `noiseHouses`, `lockedReason`, `groundCheck`, `placeResult`, `floodFill`, `tileStep`, `extrasWarnings` |
| `sim/construction.js` | `Construction`, `terminalCapacity`, `fireCategory` |
| `sim/finance.js` | `Finance`, `DAY_KINDS`, `FINANCE_IN`, `FINANCE_OUT` (the order of the Finance screen's lines) |
| `sim/calendar.js` | `Calendar` |
| `sim/loans.js` | `Loans` |
| `sim/meters.js` | `Meters`, `METERS_START` |
| `sim/market.js` | `Market`, `LOAD_AIM`, `SHORT_SHARE` |
| `sim/airlines.js` | `Airlines` |
| `sim/schedule.js` | `Schedule` |
| `sim/runways.js` | `Runways`, `Taxi`, `Track` |
| `sim/stands.js` | `Stands`, `STAND_CODES`, `STAND_TYPES` |
| `sim/terminal.js` | `Terminal`, `DESK_KINDS` |
| `sim/passengers.js` | `Passengers` |
| `sim/turnaround.js` | `Turnaround`, `Vehicles` |
| `sim/tasks.js` | `Tasks`, `TASK_ICONS` |
| `sim/flights.js` | `Flights` |
| `sim/pace.js` | `Pace`, `PACE_WHY` |
| `sim/month.js` | `Day`, `Month` |
| `sim/actions.js` | `Actions`, and its helpers `addBuilding`, `removeBuilding`, `levelTile`, `prepareGround`, `prepareRunwayGround` (only Actions call them) |
| `sim/cheats.js` | `Cheats` |

**Session 2's load order** (`tools/sim-files.js`, and index.html must match): `data/aircraft.js`, `airlines.js`, `brands.js`, `domains.js` after `data/ranks.js`; `sim/loans.js`, `meters.js`, `market.js`, `airlines.js`, `schedule.js`, `runways.js`, `stands.js`, `terminal.js`, `passengers.js`, `turnaround.js`, `tasks.js`, `flights.js`, `pace.js` after `sim/calendar.js` and before `sim/month.js`. `newGame` and `setGame` need them (`migrateGame`, `Day.begin`).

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
  finance: { cur: { in: {}, out: {} }, history: [{ month, in, out, income, spent, money }] },
  // session 2 (migrateGame adds them to a session 1 save)
  charges: { dom, intl, lcc },                         // 'low' | 'normal' | 'high' (CHARGE_LEVELS) by terminal kind
  airlines: { id: { flights, type, mood, since, low, disc, term, fallback } },
                                                       // flying here: flights a day, the aircraft type, mood 0..100, the
                                                       // month it came, months unhappy, disc { share, until } (a discount),
                                                       // the terminal it uses and whether it is not of its own kind
  offer,                                               // null or { id, airline, flights, type, discount, months, charges,
                                                       // term, fallback, made, until } (one at a time)
  offerNext, offersMade, declined: { id: month },      // the earliest month of the next offer; "Not now" until that month
  loan,                                                // money borrowed (Loans)
  meters: { airlines, passengers, neighbours, staff, safety, green },   // 0..100 (Meters.stars → 1..5); the last four are
                                                       // stubs until sessions 3–4 (green null before rank 4)
  stats: { firstFlight: { month, clock, no } | null, paxMonths: [the last 12 months' passengers] },  // paxYear = their sum
  domains: { stands, turnaround, baggage, … },         // each service's level 0..3 (DOMAINS); session 2 keeps them at 0
  day                                                  // the played day (below); null at night
}

game.day = {
  month, wind: { from: 0..7, strong: [24 × bool] },    // the day's wind (the runway direction, crosswind closures)
  flights: [f],                                        // the day's rotations, by arrival time
  stands: { standId: { occ, res } },                   // the flight at it / the flight it is kept for
  terms: { termId: { open: { counters, lanes, booths },// open today (OPEN_AT_DAWN at 05:00)
                     q: { checkin, security, passport, claim },  // queues of groups [flightId, people, minute joined, arriving 0/1]
                     bags: [[flightId, bags]], airside, long } },
  rw: { runwayId: { slots: [[from, to]] } },           // the minutes each runway is held
  trucks: [minute free],                               // the fuel trucks
  tasks: [task], later: [{ kind, target, at, by, right }], taskId,   // the tray; the duty officer's (or a team's) jobs to come
  hour, parkLeft, nextId,
  inc: { in: {}, out: {} },                            // the day's own money lines (DAY_KINDS): the night counts the month from them
  st: { scheduled, arr, dep, offBlock, onTime, delaySum, adelaySum, held, diverted, cancelled, paxDep, paxArr, paxBoarded,
        missed, lostBags, vehicles, wait, waited, maxWait: { checkin, security, passport, claim },
        tasks: { made, player, team, duty, expired, overflow, vanished } }
}

f = {                       // a flight: an arrival that turns round and leaves (Schedule.flight)
  id: 'f12', al, no: 'SK 412', type, term, fallback, intl, cargo, biz,
  sta, std, eta,            // scheduled arrival and departure, expected arrival (minutes of the day)
  booked, paxArr, freight,  // departing passengers booked, arriving passengers, tonnes of freight
  st,                       // 'sched' → 'inbound' → 'approach' → 'hold' → 'taxiIn' → 'turn' → 'push' → 'holdShort' → 'takeoff' → 'gone';
                            // or 'diverted' / 'cancelled' (why: 'runway', 'wind', 'dark', 'stand')
  stand, rw, dir, landed, inBlock, offBlock, airborne, holdFrom,   // ids and minutes (null until it happens)
  tr,                       // at the stand: { off, svc, fuel, fuelAt, fuelEnd, bags, bagsEnd, bagsAt, board, boardEnd, ready, arrived }
                            // fuel / bags: 'asked' (the task) → 'queued' / 'going' → 'done' ('none': no bags)
  checked, missed, waitSum, delay, adelay, earliest, lostBags, bagsOut, bagsSorted,
  track, trackEnd,          // [[t, u, v, z, hdg]…]: its way through time (Track)
  pos                       // { u, v, z, hdg } now, for the renderer: u, v map tiles (fractional), z px above the ground at
                            // zoom 1 (altitude × ALT_PX_PER_M), hdg radians (0 = +u, π/2 = +v); null when not on the map
}

task = { id, kind, target, t0, due }   // kind 'stand' | 'turn' (target a flight id) | 'checkin' | 'lane' | 'booth' (a terminal id)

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
  kind, size,               // a terminal: 'dom' | 'intl' | 'lcc', 0 | 1 | 2 (while growing, size is the new size)
  desks, shops              // a terminal (session 2): { counters, lanes, booths, size } installed (half of its size's most when
                            // built; Actions.buyDesk adds); shops: [brand id | null] by shop place (Terminal.placeSize)
}

run = {
  W, H, speed,              // speed: index into SPEEDS (⏸ ½ 1 2 4), SPEED_DEFAULT = 2
  pace, paceWhy,            // 'busy' | 'idle' | 'empty' (HOUR_SECONDS) and why (PACE_WHY), set by Pace every frame
  dayAcc, busyUntil,        // game minutes not yet stepped; the busy pace lingers to that minute (PACE_COOLDOWN)
  netVersion,               // bumped whenever updateLinks recomputes: the taxi fields and the stands are worked out again
  frac,                     // fractions of small money flows not yet booked (Finance.flow)
  vehicles, vehicleId,      // the apron vehicles out now (not saved): [{ id, type, flight, track, end, pos, load, variant }]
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

**state.js** — `newGame({ country, site, seed, difficulty, name, code })` makes the map (`generateMap`), the start money (`DIFFICULTY[d].budget` × the country's `price`), emits `newGame` and returns `game`. `setGame(g)` takes a loaded game (`migrateGame` adds session 2's fields to an older one; a day saved without its `game.day` begins again from its clock). `priceMul()` = country `price` × site `buildMul` (every price is × this); `landPrice(x, y)`; `footprint(type, { dir, kind, len, axis })` → `{ w, h }`; `bName(b)` → the English name (pass it through `tr`); `buildingAt(x, y)`; `curSite()` (the site with the country's variant), `countryDef()`, `diff()`.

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

**finance.js** — `Finance.spend(kind, n)`, `earn(kind, n)` (both emit `money`), `flow(kind, ±n)` (small amounts every step, fractions kept, no event), `monthly()` → `{ upkeep, wages, staff, total, lines: { type: { count, upkeep, wages } } }` (what the airport costs a month now), `staff(b)`, `upkeep(b)`, `closeMonth()` (the night). Kinds out: `build` (also desks bought), `land`, `upkeep`, `wages`, `desks` (open counters, lanes, booths by the hour), `fines` (delays, diversions, the duty officer's poor stands), `interest`, `repay`; in: `refund`, `cheat`, `landing`, `pax`, `security`, `shops`, `parking`, `cargo`, `fuel`, `stands` (parking at a stand past STAND_FREE_MIN), `rent` (the brands, at the night), `loan`. The played day's own lines (`DAY_KINDS`) are also kept in `game.day.inc`.

**calendar.js** — `Calendar.of(month)` → `{ m, year }` (m 0 = January), `label(month)` → "May · year 3" (HUD), `monthName`, `season` ('winter' | 'spring' | 'summer' | 'autumn'), `winter`, `seasonDemand`, `climate(month)` → `{ temp, snow, fog, wind, light }`, `clock(min)` → "06:30".

**month.js** — `Month.update(dt)` from the main loop with real seconds; `setSpeed(i)`, `speed()`, `pace()` ('busy' | 'idle' | 'empty'), `paceInfo()` (= `Pace.mode()`), `dayFraction()`, `now()` (the smooth minute between steps: draw with it), `night()` → the report, `dawn()`, `skip()` (a whole month at once: the rest of the day is simulated). The day runs 05:00–23:30 in fixed steps of `DAY_STEP` game minutes (`Day.step`: flights, passengers, tasks, an offer each hour); `game.clock` is the last step's minute. A game hour takes `HOUR_SECONDS[pace]` real seconds at 1× (× `AUTO_SLOW_X` on Easy with 3 tasks). Every frame it also moves the drawing: `Flights.updatePos(now)`, `Vehicles.updatePos(now)`. The night: what is still out finishes (`Flights.close`), the other `DAYS_PER_MONTH − 1` days are booked like the played one (its `inc` lines × 29), the brands' rent, the loan's interest, the month's efficiency (`DAY_WEIGHT` × the day's score + the rest × the services' level, 0.6 by hand) moves the airlines' moods (grow, cut, leave), the passengers of the month and `paxYear`, the books close (upkeep and wages), construction one night on, a brand for each terminal's first free shop place, the next month, `game.day = null`; the night shows for `NIGHT_SECONDS`, then the dawn makes the next day (`Day.begin`: the wind, the schedule, an offer when the airport works). `Day.score()` → `{ score, tasks, onTime, queues, bags, wait }` (`DAY_SCORE_W`), `Day.runTo(min)` (the tools).

**pace.js** — `Pace.mode()` → `{ pace, why, text, n, slow }`: busy while tasks are in the tray (`why` 'tasks', or 'slow' on Easy with `AUTO_SLOW_TASKS`), when one is `PACE_LOOKAHEAD` game minutes away ('soon': an arrival about to want a stand, an aircraft about to reach its stand) and for `PACE_COOLDOWN` after the tray empties ('after'); idle while flights run ('idle'); empty with none left ('dayOver') or none at all ('empty'). `text` is the HUD's English line for 🐢 / 🐇 (pass it through `tr`). `Pace.update()` sets `run.pace` / `run.paceWhy`.

**schedule.js** — `Schedule.make(dry)` → the day's flights from `game.airlines` (each airline's flights a day spread over its kind's `WAVES`, inside daylight without runway lights), `addToday(id)` (an airline accepted mid-day: its flights from `TODAY_LEAD` minutes on), `window(from)`.

**flights.js** — `Flights.get(id)`, `step(t)` (the state machine of `f.st`), `updatePos(t)`, `chargeK(f)` (× every fee: terminal kind, charge level, discount, prices), `over(f)`, `onGround(f)`, `close()`. A stand task appears `STAND_TASK_LEAD` before the arrival; an arrival takes the first free runway slot (holds, diverts after `HOLD_MAX`), rolls to a turn-off towards its stand, waits on the taxiway with no stand, taxis by the shortest path (`Taxi`), turns round, pushes back at its departure time when ready, taxis to the threshold into the wind, waits for the runway (cancelled after `DEP_WAIT_MAX`), takes off. Fees: landing at the touchdown; passengers, cargo, the stand's parking and a delay's fine (`adelay`: the airport's part beyond `ONTIME_MIN`) at the pushback; bags not sorted by then are lost.

**runways.js** — `Runways.list()`, `geo(b)`, `dir(b)` (into the day's wind), `closedWhy(b, t)` → 'wind' | 'dark' | null, `daylight()` → [sunrise, sunset], `lit(b)`, `movesHour(b)` (`RUNWAY_MOVES_HOUR`, × a large tower, hills, the valley), `capacity()`, `slots(b)`, `free`, `firstFree`, `hold`, `pick(t, dep, len)`, `turnoffs(b)`. `Taxi.field(key, targets, { vehicles })` (a Dijkstra distance field, cached until `run.netVersion` changes), `path(from, field)`, `points(tiles)`, `nearest(u, v, r)`, `passable(i)`, `isRunway(i)`, `blocked(i)` (a stand's tiles are closed to all but the aircraft going to it; vehicles keep off runways). `Track.add / line / at / end / length`.

**stands.js** — `Stands.list()` → `[{ id, b, code, contact, term, bridge, u, v, hdg, tiles, entry }]` (working stands linked to a runway; contact = touching a terminal's airside, `hdg` the parked aircraft's nose), `get(id)`, `fits(st, type)` (C < E < F; a type takes its code or bigger), `free(st, f)`, `ranked(f)`, `best(f)` (the one-tap choice: its own terminal's contact stand, a jet bridge first when its airline wants one, the smallest code, the nearest), `poor(f)` (the duty officer's), `assign(f, st)`, `release(f)`, `counts()`.

**turnaround.js** — `Turnaround.begin(f, t)` at the stand (the passengers off by bridge, stairs or bus; cleaning and catering; one task "send the fuel truck and the baggage carts"), `step(f, t)` (fuel once the passengers are off and a truck is free, boarding from `BOARD_LEAD` before departure once everything is done, waiting up to `BOARD_WAIT_MAX` for passengers still in the queues), `trucks()`. `Vehicles.list()` → `run.vehicles`: each `{ id, type, flight, pos: { u, v, z, hdg }, load, variant }` (types of contracts § 6: `fuelTruck`, `bagTug`, `bagCart`, `catering`, `stairs`, `paxBus`, `pushTug`, `loader`, `gpu`); a vehicle drives from its base (the fuel farm, the baggage hall, the cargo terminal, else the terminal) along the apron and taxiways to its place beside the aircraft, stays, drives back; `pos` null before it sets out; the push tug sticks to the nose during the pushback.

**passengers.js** — the departing passengers come `PAX_ARRIVE[kind]` minutes before departure; check-in (those with bags), security (the security fee), passport control (international flights; arrivals from abroad share the booths), the shops in the free time left (`SHOP_SPEND` × `Terminal.spendK`), the car park (`PARKING_FEE` as far as its places go); arrivals wait at the claim for their carts; checked bags are sorted at `bagRate(b)`. `Passengers.wait(b, 'checkin' | 'security' | 'passport')` → minutes a newcomer would wait; a long queue makes a task (`CHECKIN_TASK_WAIT`, …) and `queueLong` at `QUEUE_LONG_WAIT`.

**terminal.js** — `Terminal.list()`, `def(b)`, `max(b)`, `ensure(b)`, `installed(b, what)`, `usable(b, what)` (half while growing), `open(b, what)`, `setOpen(b, what, n)`, `state(b)`, `hasPassport(b)`, `forAirline(id)` → `{ b, fallback }` (its own kind, else a domestic airline in an international terminal, a low-cost one in a domestic or international; an international flight only where there is passport control), `buyCheck(b, what)`, `placeSize(b, i)` ('kiosk' | 'unit' | 'big'), `brandOk`, `brandsFor(b, i)`, `spendK(b, f)`, `rent()`, `crowd(b)` → `{ checkin, security, passport, claim, airside, waits }` (people now, at most `CROWD_MAX` each: what the renderer draws). `what` is 'counters' | 'lanes' | 'booths'.

**airlines.js** — `Airlines.needs(id)` → `[{ what: 'runway' | 'stand' | 'fire' | 'terminal' | 'passport' | 'bridges' | 'cargo', need }]`, `needsText(list)`, `canCome(id)`, `typeFor(id)`, `whoComes()` → `[{ id, name, kind, needs, text }]` ("Who comes if…": those that can come first), `maybeOffer()`, `makeOffer()`, `answer('accept' | 'discount' | 'no')`, `month(eff)`, `flying()`, `flightsToday(id)`, `temper(id)`, `termKind(id)`, `intl(id)`, `seg(id)`, `feeK(id)`. The first offer comes at the first dawn (or hour) the airport works: a runway, a tower, a fire station, a terminal with no warning, a stand (`Market.works()`); then at most every `AIRLINE_OFFER_MONTHS`, kept `OFFER_KEEP_MONTHS`. Accept: its flights at today's charges (from today when there is time); With a discount: one more flight, `OFFER_DISCOUNT[kind]` off every fee for `OFFER_DISCOUNT_MONTHS`, a happier start; Not now: it asks again after `OFFER_DECLINED_MONTHS`. At the night an airline above `GROW_MOOD` with demand and room grows by a flight a day (one a month); below `LEAVE_MOOD` for `LEAVE_MONTHS` (× its patience × the difficulty's) it cuts a flight, at 0 it leaves.

**market.js** — `Market.demand()` → `{ total, seg: { dom, intl, lcc, charter } }` (departing passengers a day: `DEMAND_BASE` × site × season × growth × attractiveness × difficulty), `attract()`, `seats(seg)`, `load(seg)` (a flight's load factor), `unserved(seg)`, `works()` → `{ ok, missing }`, `bottlenecks()` → `[{ res, term, hours, need, have, text }]` (res 'runway', 'lights', 'standC' / 'E' / 'F', 'counters', 'lanes', 'booths', 'terminal', 'bags'), `summary()` → `{ demand, served, seg, short, attract, line }` — `line` is the bottleneck line: "Demand 7 600 a day · you serve 900 · short of: security at 10–13, terminal space at 08–16".

**meters.js** — `Meters.stars(v)` (1..5 in halves), `updateAirlines()`, `departed(f)` (the Passengers meter and the airline's mood move a little with each departure: queues, a remote stand, lost bags, delay, the claim, the shops), `lost(f)`, `month(before)` → `{ key: { value, change, stars } }`.

**loans.js** — `Loans.limit()` (`LOAN_VALUE_SHARE` of the buildings' value, at least `LOAN_MIN`, × `loanMul` and the price level: Hard 75 M in Sweden), `room()`, `interest()` (a month), `info()` → `{ loan, limit, room, interest, rate }`, `take(n = LOAN_STEP)`, `repay(n = LOAN_STEP)`, `night()`.

**tasks.js** — the tray: `Tasks.need(kind, target)`, `doTask(id, choice)`, `oldest()`, `label(task)` → `{ icon, text, left, share, flight, b }` (`share` 0..1 of the deadline ring left), `valid(kind, target)`, `obvious(kind, target)`, `pending`, `drop(flightId)`, `step(t)`. A task's deadline is `TASK_DEADLINE[kind]` × the difficulty's `taskTime` (a game minute is a real second at the busy pace and 1×); missed, or over `TRAY_MAX`, it goes to the duty officer: `DUTY_LATE` minutes after the deadline, right only `DUTY_RIGHT` of the time (a poor stand + `DUTY_FINE`, lost bags). A service above level 0 (session 3) does its tasks itself.

**actions.js** — the only entry the UI calls for a change; every call returns `{ ok, reason, cost, … }` and emits an event (on failure of a building `cantBuild`):
`Actions.place(toolId, o)` (any tool; drag tools go to `tiles`) → `{ ok, b, cost, warnings }`; `Actions.tiles(toolId, x0, y0, x1, y1)` (also `line` / `rect`) → `{ ok, count, cost, refund }`; `Actions.demolish(id)` → `{ ok, refund }` (`DEMOLISH_REFUND` of its value); `Actions.expand(id)`; `Actions.extendRunway(id, len)`; `Actions.upgrade(id, key)`. Session 2: `doTask(id, choice?)` (one tap; `choice` a stand id), `doOldest()` (Q), `assignStand(flightId, standId)` (a plane dragged to a stand, before it heads there), `setOpen(termId, what, n)`, `buyDesk(termId, what)`, `setShop(termId, place, brandId | null)`, `setCharges(kind, level)`, `answerOffer('accept' | 'discount' | 'no')`, `takeLoan(n?)`, `repayLoan(n?)`.

**cheats.js** — `Cheats.byKey(e)` (a keydown; Shift+M, Shift+1…6, Shift+N, Shift+B, Shift+E by `e.code`) → the banner's text or null; also `money()`, `rank(n)`, `skipMonth()`, `finishAll()`, `event()` (Shift+E: no events until session 4), `offer()` (an airline's offer now; no key). Each marks `game.cheated` and emits `cheat` { text }.

**core/storage.js** — `Store.saveGame(game)` (save every few seconds and on `visibilitychange` / `pagehide`), `Store.loadGame()` → a game or null (missing, broken, another `SAVE_VERSION`), `hasGame()`, `clearGame()`, `checkpoints()` / `setCheckpoints(list)`, `records()` / `setRecords(r)`, `get/set/remove/getJSON/setJSON` for the keys of contracts § 5 (`STORE_KEYS`). A save is 6–11 k characters. **core/settings.js** — `Settings.load()`, `get(k)`, `set(k, v)` (`skyHub.settings.v1`, defaults `SETTINGS_DEFAULTS`), `difficulty()` / `setDifficulty(d)`, `sound()` / `setSound(on)`, `lang()` / `setLang(l)`.

**core/i18n.js** — `tr('English text', { params })`; until `data/lang-ru.js` (`TEXT_RU`) and `data/lang-sv.js` (`TEXT_SV`) exist (session 5) every language shows English. `fmtMoney(v)`: `4 700`, `35 k`, `1.5 M`, `120 M` (ru `35 тыс.`, `120 млн`; sv `35 tn`, `120 mn`), with no-break spaces. Texts from `data/` tables (building, country, site, rank names, `gives`, pros and cons) are English and passed to `tr()` by the UI.

## Numbers chosen in session 1 that SPEC.md does not give

- The start budget is `DIFFICULTY[d].budget` × the country's price level (Norway and Iceland 360 M at Medium, Spain 240 M, Greece 225 M), so a country's prices and its budget go together; the minimal airport costs 228 M at level 1 (Sweden, Finland), 274 M in Norway and Iceland, 301 M on Iceland's island (`buildMul` 1.1). On Hard (225 M at level 1) it does not fit: the player needs the loan of session 4 (SPEC's "a low-cost terminal instead" cannot help: it opens at rank 2).
- Per tile of 50 m, at price level 1: road 0.3 M, fence 0.05 M, bulldozer 0.05 M, forest clearing 0.2 M, lava rock 0.1 M, embankment over water 6 M; land: capital 1.2 M, coast 0.8 M, island 0.6 M, valley 0.5 M, north 0.15 M (water half).
- Nights: runway 2 / 3 / 4 by length, towers 1 / 3, fire station, fuel farm, depot, de-icing pad, baggage hall 1, sorting system 3, cargo 4, hotel 4, offices 3, multi-storey car park 3, railway station 8; stands, paving, the car park and the bus stop at once.
- Staff: runway 4, small tower 6, large 18, fire station 12 (+3 a truck), car park 1; upkeep 2–5 % of the value a year by type; paving 3 %.
- Lengthening a runway costs the price difference + `EXPAND_EXTRA`, like a terminal's growth.

## Numbers and choices of session 2 that SPEC.md does not give

- **The month from the played day:** the other 29 days earn and cost what the played day did (its `inc` lines × 29); the played day's score moves the month's efficiency (`DAY_WEIGHT` 0.5, the rest the services' level: 0.6 by hand), which moves the airlines' moods. A good day is thus worth 30 good days of money, and a bad one (fines, lost passengers, shop time lost in queues) costs 30 times.
- **The airport works** with a runway, a tower, a fire station, a terminal with no warning and a stand linked to the runway; the first offer comes at the first dawn it works (≈ 1.3 real minutes after the minimal airport is placed, through its construction nights at the empty pace). Without runway lights the schedule fits between sunrise and sunset (the bottleneck line names the dark hours).
- **The tray at level 0:** a flight makes two tasks (its stand; its turnaround — the fuel truck and the baggage carts in one), plus the terminal's queues. Deadlines 10 / 10 / 12 game minutes (= real seconds at 🐢 and 1×); the busy pace starts `PACE_LOOKAHEAD` 10 minutes before a task and lingers `PACE_COOLDOWN` 5 after the tray empties. Measured by day-check: 2.5–4 tasks a real minute in the first months of the minimal airport, the busiest minute 4–7; 20 flights a day at level 0 bring 9–10 at the peak — the push towards people and systems (session 3).
- **Desks:** a terminal is built with half its size's counters and lanes (and booths), one of each open at dawn; the rest are bought (`DESK_PRICE`) and opened by hand (`DESK_COST_HOUR` an open hour). A small domestic terminal has 1 lane of 2: its security queue is the first bottleneck.
- **Fuel:** without a fuel farm the supplier's one truck fuels (no fuel income); a farm's trucks earn `FUEL_FEE_PER_T`.
- **Airlines:** separate ids for a home airline's long-haul (`finnairLong`, `iberiaLong`) and domestic (`icelandairDom`) arms; a foreign airline's flights are all international (no Schengen); business jets and cargo use no terminal. Each airline's temper (patience, the charges it minds, punctuality, contact stands, a quick turn for low-cost) follows its public business model only.
- **Money of the minimal airport** (Sweden, Medium, 3–11 flights a day in its first 6 months, played by hand): 4–6 M in, 3.5–4.7 M out a month (wages 1.9 M, desks 1 M, upkeep 0.6 M); left to the duty officer, fines take 1–2 M more. The bigger airport of day-check (a medium terminal, 9 stands, 4–14 flights): 4–13 M in, 7 M out.

Not built in session 2: levels 1–3 of the services (the numbers in `data/domains.js` are stubs; `game.domains` stays 0), rank-ups from `paxYear` (session 4), the Neighbours, Staff, Safety and Green meters (kept at their start values), snow, de-icing and the events (Shift+E is a stub), terminal gates and walking distances inside a terminal (a remote stand costs the bus), cargo and business jets with no terminal of their own (they use the stands and pay landing and cargo fees), the vehicles are not saved (a game loaded mid-day goes on without those that were out).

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
| `night` | `{ report }` | report = `{ month, label, next, completed: [{ id, type, name }], building: [{ id, type, name, left }], upkeep, wages, spent, income, out, in, money, change }` + session 2: `day` (the played day: `{ score: { score, tasks, onTime, queues, bags, wait }, flights, arr, dep, onTime, offBlock, delay, airportDelay, diverted, cancelled, held, lost: { why: n }, paxDep, paxArr, missed, lostBags, maxWait, tasks, inc }`), `rest` `{ in, out }` (the other days), `rent`, `interest`, `loan`, `eff`, `pax`, `paxYear`, `meters` `{ key: { value, change, stars } }`, `airlines` `{ grew, cut, left }`, `brands` `[{ term, place, brand }]`, `offer` |
| `dawn` | `{ month, label }` | the next played day begins |
| `speed` | `{ speed }` | `Month.setSpeed` |
| `rank` | `{ rank, from, cheat }` | a new rank (session 1: only the cheat) |
| `cheat` | `{ text }` | any cheat: show the banner |
| `taskNew` / `taskExpired` | `{ task }` | a task in the tray / its deadline passed (the duty officer takes it) |
| `taskDone` | `{ task, by: 'player' \| 'duty' \| 'team' \| 'system', late }` | |
| `standAssigned` | `{ f, stand }` | |
| `flightLanded` / `flightDeparted` | `{ f }` | the touchdown / the lift-off |
| `flightAtStand` | `{ f, stand }` | in-block: the turnaround begins |
| `pushback` | `{ f }` | off-block: the fees are paid |
| `flightDiverted` / `flightCancelled` | `{ f, why }` | why 'runway' (no slot), 'wind', 'dark', 'stand' |
| `queueLong` | `{ b, which, minutes }` | a queue past `QUEUE_LONG_WAIT` (at most once an hour per queue) |
| `counterOpened` | `{ b, what, open, was }` | counters, lanes or booths open changed |
| `deskBought` | `{ b, what, n, cost }` | |
| `offer` / `offerExpired` | `{ offer }` | an airline's offer waits / went unanswered |
| `offerAnswered` | `{ offer, choice }` | 'accept', 'discount', 'no' ('gone': it can no longer come) |
| `airlineJoined` | `{ id, flights, type }` | |
| `airlineGrew` / `airlineCut` | `{ id, flights }` | at the night |
| `airlineLeft` / `discountEnded` | `{ id }` | at the night |
| `brandOpened` | `{ b, place, brand }` | a brand took a free shop place (at the night) |
| `shopSet` | `{ b, place, brand }` | `Actions.setShop` |
| `charges` | `{ kind, level, from }` | |
| `loan` | `{ loan, delta }` | |

## The tools (Node, no browser)

- `tools/sim-files.js` — the sim's files in load order and `load({ minimal, quota, overrides })` → a `vm` context with an in-memory localStorage; `ctx.run('game.money')`.
- `tools/minimal-airport.js` — `MinimalAirport.plan()` / `build()` → `{ ok, cost, built, failed, warnings }`: a 1 800 m runway, a taxiway, an apron with 3 C stands, a small domestic terminal, a small tower, a fire station, the road from the highway, a car park on a fresh start plot (228 M at the price level 1). A plain script: load it with `{ minimal: true }` in Node, or in the browser by a `<script>` tag / the console.
- `node sky-hub/tools/mapgen-check.js [--seeds N] [--only se.capital] [--svg [--seed N]]` — every country × site × 50 seeds: the map is sane, the minimal airport fits in the Medium budget with no warning, a 2 500 m runway fits after buying land (not required on an island or in a valley: reported), determinism; `--svg` writes `docs/maps/<country>-<site>.svg`, a plan from above with a 10-tile grid. Run after changing the generator, the sites, the countries' land or the placement rules.
- `node sky-hub/tools/day-check.js [--months N] [--only minimal|bigger|countries] [--set NAME=value]` — plays months headless frame by frame at 1× (a minimal airport and a bigger one, a hands bot that reacts after 3 s and does at most 5 tasks a real minute, and an idle bot; every country's capital idle for 3 months) and prints the flights, delays, queue peaks, tasks a real minute, the real minutes of a day, the money by line, the bottleneck line and the time to the first flight; checks determinism, a mid-day save → load, a session 1 save, Hard with its loan, the tray's actions, the offer's answers. `--set` tries a constant without editing constants.js. Run after any change in sim/ or the numbers.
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

// session 2 — a minimal airport with an airline and flights at mid-day
newGame({ country: 'se', site: 'capital', seed: 1 }); MinimalAirport.build(); Construction.finishAll();
Month.skip();                     // the dawn it works: an offer waits (game.offer)
Actions.answerOffer('accept');    // its flights from today
Day.runTo(game.day.flights[0].eta - 0.5); // the first one on final (f.pos), its stand task in the tray (or Day.runTo(12 * 60))
Month.setSpeed(2);                // and on at 1× (the page's loop calls Month.update)

// every task done with one tap (what the hands bot does), or the oldest (Q)
for (const k of game.day.tasks.slice()) Actions.doTask(k.id);
Actions.doOldest();

// a long security queue: the lanes closed for the hour before a departure, then one opened again
const t = Terminal.list()[0], f1 = game.day.flights[1]; Day.runTo(f1.std - 90); Actions.setOpen(t.id, 'lanes', 0);
Day.runTo(f1.std - 40); Actions.setOpen(t.id, 'lanes', 1); Passengers.wait(t, 'security'); Terminal.crowd(t);

// an offer waiting (when an airline can come; else see Airlines.whoComes())
game.offer = null; Cheats.offer(); game.offer;

// the bottleneck line, "Who comes if…", the loan
Market.summary().line; Airlines.whoComes().slice(0, 5); Loans.info(); Actions.takeLoan(); Actions.repayLoan();
```

What the screens read: the tray `game.day.tasks` with `Tasks.label(k)`; the aircraft `game.day.flights` with `f.pos` (null when not on the map) and `AIRCRAFT[f.type]`, `AIRLINES[f.al].livery`; the vehicles `Vehicles.list()`; the people `Terminal.crowd(b)` per terminal (and `f.tr` for who is boarding); the pace `Month.paceInfo()`; a terminal's card `Terminal.installed / usable / open(b, what)`, `Terminal.max(b)`, `Terminal.buyCheck(b, what)`, `b.shops` with `Terminal.placeSize(b, i)`, `Terminal.brandsFor(b, i)`, `BRANDS[id]`; the Airlines screen `game.airlines`, `game.offer`, `Airlines.whoComes()`, `Market.summary()`; the Finance screen `game.finance.cur` and `history` by `FINANCE_IN` / `FINANCE_OUT`, `game.charges`, `Loans.info()`; the meters `game.meters` with `Meters.stars(v)`; the night card the `night` report.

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
