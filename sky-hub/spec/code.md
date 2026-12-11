# Sky Hub — the code as built

Part of [SPEC.md](../SPEC.md), written by the sim track ([plan.md](plan.md)). How the logic is built: the files and their globals, the state's shape, each sim module's functions, the events, the tools, and recipes that put the game into a state. The shared ids, footprints and coordinates are in [contracts.md](contracts.md). Session 1 · track A wrote it, session 2 · track A added the played day, session 3 · track A the people and the systems; whoever changes the sim updates it in the same change.

## Files and globals

Plain scripts, loaded in this order (contracts § 4); every top-level name below is a global shared by all the scripts of the page (and of one Node `vm` context). Nothing in these files touches the DOM, draws or plays a sound (`core/i18n.js` skips its DOM parts when there is no `document`), so all of it runs in Node.

| File | Globals |
|---|---|
| `constants.js` | every tuning number in sections (map, time, money, building, difficulty, save & settings, render & ui — the last one empty, for track C); `MIO` = 1 000 000; the enums `T_*` (terrain), `L_*` (tile layers), `TERRAIN_NAMES`, `LAYER_NAMES`, `MONTH_NAMES` |
| `data/countries.js` | `COUNTRY_ORDER`, `COUNTRIES` (round 4: `first` — `'easy'` / `'tough'`, the New game card's badge) |
| `data/sites.js` | `SITE_ORDER`, `SITES`, `SITE_VARIANTS` (`hard` = the "Tricky map" badge; `tight` and, round 4, `early2` open the second runway at `RUNWAY2_RANK_TIGHT`) |
| `data/names.js` | `AIRPORT_NAMES`, `CODE_LETTERS` |
| `data/buildings.js` | `BUILD_TABS`, `BUILDINGS`, `BUILD_TOOLS` |
| `data/terminals.js` | `TERMINAL_KIND_ORDER`, `TERMINAL_KINDS`, `TERMINAL_SIZE_NAMES`, `TERMINALS` |
| `data/ranks.js` | `RANKS` |
| `data/aircraft.js` | `AIRCRAFT` (session 2: the 15 types of contracts § 6 with `mtow`, `seats`, `freight`, `turn`, `code`, `fire`, `runway`, `src`, `check`) |
| `data/airlines.js` | `AIRLINE_KINDS` (each with a one-word `tag`: filter chips, the mark of `Airlines.label`), `AIRLINES` (95 airlines, round 4 · E: 89 real and 6 invented, `fictional: true`; `name`, `code`, `kind`, `home`, `intlHome`, `countries`, `types`, `temper`, `livery`, `src`, `check`, and the optional `share` — × the kind's `share` among the offers) |
| `data/brands.js` | `BRAND_PLACE_SIZES`, `BRANDS` (64 real shop and café chains, the country's own first: `name`, `short` (the sign's name, at most `BRAND_SHORT_MAX` = 11 letters; required for a longer `name`), `kind`, `size`, `rent`, `spend`, `fit`, `countries`, `sign`, `glyph`, `check`; `node sky-hub/tools/brands-check.js` checks the data, the signs' contrast and that no two brands of a country have alike signs) |
| `data/domains.js` | `DOMAINS` (the services' ladder: 0 by hand, 1 people, 2 a system, 3 integrated — each service's department, union, chief's outfit, vetting, the work its staff grow with (`unit`, `per`, `reach`), and per level staff, price, licence, delay, right, eff, IT jobs, mtbf, fix), `TASK_DOMAIN` |
| `data/people.js` | `PEOPLE_NAMES` (first names and surnames by country; `lastF` / `lastM` in Greece and Iceland, two surnames in Spain), `CHIEF_TRAITS` (strengths and weaknesses with their perks), `DEPT_IT` |
| `data/weather.js` | `WEATHER` (session 4: by country — the latitude, the chances by month of snow, freezing rain, fog, storms, gales, heat and the northern lights), `WEATHER_SITES` (each site's changes) |
| `data/events.js` | `EVENTS` (session 4: the random events — name, icon, kind 'trouble' \| 'good' \| 'peak', weight, months, countries, rank, needs, text), `YEAR_PEAKS` (Christmas) |
| `data/asks.js` | `ASKS` (session 4: the owner's asks in their order — id, rank, grant in M, text, goal), `ASK_ENDLESS` (round 3 · LATE: what the owner asks when the list is used up) |
| `data/programmes.js` | `PROGRAMMES` (round 3 · LATE: the grand programmes — id, icon, name, text) |
| `core/utils.js` | `clamp`, `lerp`, `smoothstep`, `seededRandom`, `hashString`, `hash2`, `distToRect`, `b64encode`, `b64decode`, `packBytes`, `unpackBytes` |
| `core/events.js` | `GameEvents` (`on`, `off`, `emit`, `clear`) |
| `core/i18n.js` | `LANGS`, `LANG_KEY`, `LANG_FLAGS`, `NBSP`, `I18N` (`load`, `set`, `get`, `onChange`, `applyDom`, `buildPickers`), `tr`, `trIn`, `MONEY_UNITS`, `fmtNum`, `fmtMoney` |
| `core/storage.js` | `STORE_KEYS`, `GAME_ARRAYS`, `Store` |
| `core/settings.js` | `Settings` |
| `sim/state.js` | `game`, `run`, `idx`, `inMap`, `siteDef`, `countryDef`, `curSite`, `diff`, `priceMul`, `landPrice`, `bDef`, `terminalDef`, `bName`, `runwayName`, `buildingAt`, `nextId`, `footprint`, `eachTile`, `reindex`, `migrateGame`, `newGame`, `setGame`, `mapChanged` |
| `sim/mapgen.js` | `generateMap`, `suggestName`, `suggestCode`, and its helpers `valueNoise`, `noiseField`, `quantileAbove`, `distanceField`, `summedArea`, `frameRect`, `frameTile`, `frameLocal`, `findPath`, `DIR4` |
| `sim/placement.js` | `TOOL_BY_ID`, `SIDE_STEP`, `placeCheck`, `checkBuilding`, `checkTerminal`, `checkRunway`, `checkTiles`, `expandCheck`, `extendCheck`, `upgradeCheck`, `isContactStand`, `buildingWarnings`, `needsWarnings`, `lineTiles`, `rectTiles`, `runwayZones`, `runwayNoise`, `sideTiles`, `ringTiles`, `terminalBuildingRect`, `updateZones`, `updateLinks`, `crosswindShare`, `noiseHouses`, `lockedReason`, `groundCheck`, `placeResult`, `floodFill`, `tileStep`, `extrasWarnings`; round 4: `crosswindClosed`, `crosswindDirs`, `compassName`, `skyYear`, `crosswindWarning`, `noiseUnits`, `runwayHillsK`, `hillsWarning`, `terminalLacks`, `aircraftAbout`, `moveWaitsForNight`, `moveBlock`, `moveCheck`, `lackText`, `loanAdvice`, `firstAirportCost`, `startLoan` |
| `sim/construction.js` | `Construction`, `terminalCapacity`, `fireCategory`, `fireCover`, `fireCovers` (session 4 · A2) |
| `sim/finance.js` | `Finance`, `DAY_KINDS`, `FINANCE_IN`, `FINANCE_OUT` (the order of the Finance screen's lines), `FINANCE_NAMES` (their English names) |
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
| `sim/people.js` | `People` (session 3: departments, chiefs, absence, strikes, unions, the Staff meter, wages) |
| `sim/systems.js` | `Systems` (session 3: the ladder, who does a task, systems, breakdowns, the drill, efficiency, payback) |
| `sim/weather.js` | `Weather`, `WX_KINDS` (session 4) |
| `sim/events.js` | `Events` (session 4) |
| `sim/ranks.js` | `Ranks` (session 4) |
| `sim/asks.js` | `Asks` (session 4; round 3 · LATE: the later list, endless asks) |
| `sim/programmes.js` | `Programmes` (round 3 · LATE) |
| `sim/debt.js` | `Debt` (session 4) |
| `sim/checkpoints.js` | `Checkpoints` (session 4) |
| `sim/invest.js` | `Invest`, `INVEST_TURNS`, `INVEST_FLIGHT` (session 4) |
| `sim/month.js` | `Day`, `Month` |
| `sim/actions.js` | `Actions`, and its helpers `addBuilding`, `removeBuilding`, `levelTile`, `prepareGround`, `prepareRunwayGround` (only Actions call them) |
| `sim/cheats.js` | `Cheats` |

**Session 2's load order** (`tools/sim-files.js`, and index.html must match): `data/aircraft.js`, `airlines.js`, `brands.js`, `domains.js` after `data/ranks.js`; `sim/loans.js`, `meters.js`, `market.js`, `airlines.js`, `schedule.js`, `runways.js`, `stands.js`, `terminal.js`, `passengers.js`, `turnaround.js`, `tasks.js`, `flights.js`, `pace.js` after `sim/calendar.js` and before `sim/month.js`. `newGame` and `setGame` need them (`migrateGame`, `Day.begin`).

**Session 3's load order:** `data/people.js` right after `data/domains.js`; `sim/people.js`, `sim/systems.js` after `sim/pace.js` and before `sim/month.js` (`migrateGame` calls `People.fresh`, `Day.begin` calls `People.dawn` and `Systems.dawn`).

**Session 4's load order:** `data/weather.js`, `data/events.js`, `data/asks.js` right after `data/people.js`; `sim/weather.js`, `sim/events.js`, `sim/ranks.js`, `sim/asks.js`, `sim/debt.js`, `sim/checkpoints.js`, `sim/invest.js` after `sim/systems.js` and before `sim/month.js`. They only define objects at load; every call into them happens later, so their order among themselves does not matter.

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
  domains: { stands, turnaround, baggage, … },         // each service's level 0..3 (DOMAINS; Systems.setLevel)
  day,                                                 // the played day (below); null at night
  // session 3 (migrateGame adds them to a session 1 or 2 save)
  people: {
    depts: { id: dept },          // a department for each service at level ≥ 1 (its key the service's) and 'it' while
                                  // there are systems
    cands: { id: { list: [chief, chief], made } },     // a pair of candidates waiting (list [] after "neither": a new
                                                       // pair at the next dawn)
    talks: [{ dept, demand, until, made }],            // a union's salary talks waiting for the player's offer
    strike: null | { dept, month, from, why, demand }, // a strike on the played day of `month` from minute `from`
    strikeNext: null | { dept, why, demand },          // a strike called for the next dawn
    flu: month | null,            // the month of the last flu wave
    traffic: { flights, pax, intl } | null,            // the last played day's (the teams' size follows it)
    seq, dawn,                    // the candidates' counter; the last month whose dawn was handled
    stats: { strikes, talks, refused, hired, fired, retrained, chiefs, chiefsLeft }
  },
  systems: { id: { since, drill, fails, downMin, how } }  // a service at level 2–3: the month it came, the drill
                                  // (выучка) 0..100, breakdowns and minutes down so far, 'retrain' | 'fire' | 'none'
}

dept = { morale, fatigue, skill (0..100), wageX (× the wage, from the unions' deals), bonus (morale from deals and
         lay-offs, fading), chief: null | chief, since, vetting: month | null (counts from that month),
         union: { next (the month of its next talks), mood 0..100 } }
chief = { id, first, last, name, gender 'f' | 'm', age (at hire), traits: [s1, s2, w], strengths: [s1, s2], weakness,
          salary (a month), since, look: { seed, country, gender, age, outfit, mood } }  // CHIEF_TRAITS ids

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
  away: { dept: share },                               // session 3: each department's absence today (People.dawn)
  down: { id: { why, from, until, by } },              // systems down now (why 'breakdown' | 'update' | 'power' | 'linked')
  downMin: { id: minutes }, sched: [{ at, kind: 'update' | 'power', dom }],   // minutes down today; troubles to come
  inc: { in: {}, out: {} },                            // the day's own money lines (DAY_KINDS): the night counts the month from them
  st: { scheduled, arr, dep, offBlock, onTime, delaySum, adelaySum, held, diverted, cancelled, paxDep, paxArr, paxBoarded,
        missed, lostBags, vehicles, wait, waited, maxWait: { checkin, security, passport, claim },
        tasks: { made, player, team, duty, expired, overflow, vanished, back }, byDom: { id: tasks a team or system did } }
                                                       // back: tasks of a service above level 0 that came to the tray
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
                                       // session 4: 'plough' (a runway), 'deice' / 'board' (a flight), 'animal' | 'fix' | 'child' (the event's target)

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
  zonesDirty, linksDirty,   // set by every change; read the arrays above only after updateLinks() (it updates the zones too)
  moveTonight, hold, holdOff, startHold  // round 4 · C, not saved: the id of a runway or terminal to move at the night; the UI has a tool, ghost or drag in hand
                            // (Month.held; set through Month.hand(on)); the player pressed a speed or Space, so the clock runs with a tool in hand — until
                            // the hand changes (Month.hand, toolPicked: second pass · H1); a new game waits, paused, for its first tool (game.js holdStart;
                            // Month.waitWhy() 'start')
}
```

**The start plot's frame.** `game.plot.frame = { ox, oy, ax, ay, bx, by }`: the local tile (a, b) is the map tile (ox + a·ax + b·bx, oy + a·ay + b·by). `a` runs along the plot (0 … pw − 1), `b` across it: b = 0 is the runway's side, b = ph − 1 the landside, b = ph the highway. `tools/minimal-airport.js` lays the airport out in it.

**Session 4's state** (`migrateGame` adds every field to a save of sessions 1–3, so they load and go on):

```js
game += {
  uid,                      // the game's id for its checkpoints (Checkpoints.uid)
  snowCover,                // 0..1, snow on the ground, kept across the months (Weather.cover)
  events: { next, peak: { id, month } | null, log: [{ id, month }] },     // sim/events.js
  asks: { open: [{ id, since, run, best, moved, def? }], done: { id: { month, grant, failed?, skipped?, postponed? } },
          later: [{ id, month, dismissed? }], endless: n },   // sim/asks.js (round 3 · LATE: `later`, `endless` and the open entries' progress marks are made lazily; old saves have none)
  prog: { levels: { noise, green, academy }, sponsor: { level, until }, gala: { last, n }, title: { month } | null },   // sim/programmes.js (round 3 · LATE; lazily made)
  debt: { months, max, graced? },    // counted months in a row closed below zero, the most so far, the first red month forgiven (sim/debt.js; round 4 · B25: a small overdraft and a month the season closes are not counted)
  safety: { closed: { what: 'runway' | 'terminal', id, why, since } | null, risks: { fire, birds, snow, pavement, security }, airprox },
  over: null | { why: 'bankrupt', month, money, loan },                   // the clock stops (sim/month.js)
  meters: { …, neighbours, safety, green },   // green: null before GREEN_RANK
  stats: { …, paxMonths: [12], ranks: { n: { month, played, cheat } }, played /* real s */, types: { type: departures }, finale, duty /* the last day's duty-officer share */,
           dutyAvg /* session 4 · A2: that share averaged over the days (DUTY_AVG_K): what the airlines judge */,
           eff /* round 4 · D44: the last month's efficiency */, jobs /* D47: the last played day's jobs of each service */, pwhy /* D44: the Passengers meter's causes of the last played day */,
           hands: [{ month, made, player, duty, team, system, back }] /* session 4 · A2: who did the played day's tasks, a month each
                    (the last TASK_STATS_MONTHS): made reached the tray; team and system did theirs by themselves; back = made by a service above level 0 */
           shortHist: [[[res, term]…]…] /* round 4 · second pass, G1: the nights' bottleneck lines of the last 12 months (written in sim/airlines.js month; the payback cards' "short" window, Invest.shortYear); absent in old saves */,
           paxYearLog: [n…] /* round 4b · I7: paxYear at the end of each of the last RANK_ETA_LOG (7) months (sim/month.js; Ranks.growth); absent in old saves */ }
}
day += { wx, ev }           // the day's weather (Weather.make: per hour 0..1 of each WX_KINDS, rw: { id: snow mm }, plough: { id: until },
                            // heat, aurora) and its event (Events: { id, at, until, on, over, rw?, term?, flight?, done? })
runway b += { since, movesCache }           // since: the month it was paved or resurfaced (Safety's pavements); movesCache in run only
airline += { term2 }        // a big airline split over two terminals: every other flight uses the second (sim/airlines.js split)
airline += { splitCap }     // session 4 · A2: the main terminal's capacity when it split: it joins back only into a bigger one
f.tr += { call }            // session 4 · A2: the boarding call — 'asked' (a 'board' task waits: another departure within BOARD_CALL_GAP),
                            // 'done', 'none' (no call needed); set at std − BOARD_LEAD, boarding starts once it is not 'asked'
day.st.tasks += { system }  // session 4 · A2: of `team`, the jobs a system did
```

localStorage (core/storage.js): `skyHub.records.v1` — `{ easy | medium | hard: { 'n': { months, played, name, code, country, site, date } } }` (the best time to each rank, `Store.records()` / `setRecords`); `skyHub.checkpoints.v1` — `[{ id, uid, kind: 'dawn' | 'rank', rank, month, label, money, loan, debt, created, save }]` (`Store.checkpoints()` / `setCheckpoints`).

## The sim, module by module

**state.js** — `newGame({ country, site, seed, difficulty, name, code })` makes the map (`generateMap`), the start money (`DIFFICULTY[d].budget` × the country's `price`), emits `newGame` and returns `game`. `setGame(g)` takes a loaded game (`migrateGame` adds session 2's fields to an older one; a day saved without its `game.day` begins again from its clock). `priceMul()` = country `price` × site `buildMul` (every price is × this); `landPrice(x, y)`; `footprint(type, { dir, kind, len, axis })` → `{ w, h }`; `bName(b)` → the English name (pass it through `tr`; a runway's comes translated, `runwayName(len)`); `buildingAt(x, y)`; `curSite()` (the site with the country's variant), `countryDef()`, `diff()`.

**mapgen.js** — `generateMap(country, site, seed)` → `{ W, H, terrain, elev, dens, owned, layer, towns, plot, wind }` without touching `game` (the New game previews can call it freely; ~60–150 ms a map). The same three arguments always give the same map. `suggestName(country, site, seed)`, `suggestCode(name, country)` → "NRV".

**placement.js** — `placeCheck(toolId, o)` for every tool of `BUILD_TOOLS` → `{ ok, cost, reason, warnings, tiles, skipped, fp, steps?, zones? }`:

| Tool | o | Notes |
|---|---|---|
| `runway1800` / `2500` / `3300` | `{ x, y, axis }` the centre tile | `fp` its footprint, `zones` `{ tiles, strip, approach }` as [x, y] lists (they may run off the map) for the ghost |
| `terminalDom` / `Intl` / `Lcc` | `{ x, y, dir }` the plot's top corner | the whole plot (contracts § 1) |
| a building or a stand | `{ x, y, dir }` its top corner | dir only for oriented types |
| `taxiway`, `road`, `fence`, `bulldoze` (drag `line`) | `{ x0, y0, x1, y1 }` | an L from the first tile, the longer side first (`lineTiles`) |
| `apron`, `buyLand`, `buyHouses` (drag `rect`) | `{ x0, y0, x1, y1 }` | a rectangle (`rectTiles`) |

`reason` and `warnings` are short texts already through `tr()` (`detail`: the same refusal with the number of tiles it concerns, "Mountains: 3 tiles" — what the UI shows; `reason` stays the plain text the bot and the checks compare): "Not your land", "Can't build on water", "Mountains", "Hills", "In the town", "The highway is here", "Outside the map", "Something is already here", "Runway safety strip: nothing may stand here", "Approach zone: nothing tall here", "Locked: rank N", "Only in countries with snow", "Not enough money", "Stands go on the apron", "Three runways at most", "In the valley a runway runs only along it", "Only houses in a noise footprint", "Nothing to remove here"; warnings "Not connected to a runway", "No road", "The road does not reach the highway", "No apron on the airside", "No apron next to it", "Clearing the ground: N", "Embankment over water: N", "Money for k of n tiles", "Closed by crosswind about N % of the time" (+ "(the other axis: about M %)" or "on either axis: a second runway on the other axis would cut that to about M %, a parallel one would not help", round 4), "Hills under the approach: N tiles, about −X % (M movements an hour)", "Houses in its noise: about N" (+ "(turned: about M)" / "(a turned runway needs more land)" / "(a turned runway does not fit here)"), "Neighbours: about −A points at 30 flights a day, −B at 120", "No taxiway joins it to a stand: no flights use it" (a built runway's card). A refusal for money carries `short` (what lacks; `lackText(short, loan)` → "Not enough money: 3 M short · the bank would lend 20 M"); a terminal's result carries `lacks` (what it needs to work: "no apron", "no road"…). A line or rectangle's `steps` are the tiles it changes in order (built as far as the money goes), `skipped` the tiles it cannot ([x, y, reason]: draw them red), `tiles` = the steps' tiles.

The rules: everything stands on owned land, never on the town, mountains, hills or the highway; water takes only paving (runway, taxiway, apron, road) on an embankment (`FILL_PRICE` a tile); forest and lava rock are cleared at a cost. A runway's own tiles and its safety strip (±`RUNWAY_STRIP` tiles beside it) must be owned; nothing but taxiways and aprons may stand in a strip; nothing tall (`tall` types and terminals) in an approach zone (`APPROACH_LEN` tiles beyond each end, 5 wide). Stands go on apron tiles only. A terminal's plot is occupied whole from the start, so its reserve stays free.

Also: `buildingWarnings(b)` (the card's warnings; a runway's: no tower, no fire station, crosswind, hills under the approach), `expandCheck(b)` → `{ ok, cost, reason, to, nights }`, `extendCheck(b, len, opts)` → the best fit `{ ok, cost, reason, start, fp, zones, nights }` (one end or both; `opts.ignoreLand` to see where land would be needed), `upgradeCheck(b, key)` → `{ ok, cost, reason, level, max }`, `isContactStand(b)`, `terminalBuildingRect(b, size)` → the building on the plot in tiles from the plot's corner, `crosswindShare(axis, limit?, axes?)` (the rose share that crosses the runway above CROSSWIND_SIN, or `limit`; with `axes` only the winds that cross all of them), `crosswindClosed(axis, axes?)` (the share of time closed: the rose × the year's strong-wind hours, in a gale hour (`GALE_START`, `GALE_HOURS`) at `CROSSWIND_SIN_GALE`; `skyYear()` has the hours; the warning above CROSSWIND_WARN; `tools/wind-check.js` checks it against drawn days), `noiseUnits(axis, x, y, n, len)` (the houses' units a footprint covers; ×10 is what the warnings say), `extendCheck(b, len, { buyLand: true })` → also `land`, `buy` (the tiles of the runway and strip that are not owned: bought with the lengthening, `Actions.extendRunway(id, len, true)`), `opts.ignoreLock` (`Runways.canReach` asks about the map, not the rank), `startLoan(country, site, difficulty)` → `{ cost (the smallest airport, `MINIMAL_AIRPORT`), budget, short, loan }`, `noiseHouses()` → `{ tiles, houses }`, `updateLinks()` before reading `run.strip / approach / noise / taxiLinked / roadLinked`. Round 4 second pass: `crosswindWarning(axis, others, card)` (the other runways' axes → the three texts of a second runway's ghost, or the whole airport's figure on a card; '' in a one-axis valley), `otherAxes(self)`, `neighboursLine(units)`, `extendNoise(b, len, start)` / `extendNoiseText(b, len, start)` (the houses under all the runways' noise before and after a lengthening: the Lengthen buttons' line), `runwayNoiseLines(b)` (a built runway's noise on its card; kept out of `buildingWarnings`, which say what keeps a thing from working), `runwayRoomFor(len, without)` (is there a place for a new runway of that length anywhere, with the land bought and money, rank and court ignored; `without` — a runway lifted first as Move does; a cheap pass over the terrain, then the real `checkRunway`; behind `Runways.reach` / `roomForAnother`), `growing(b)` (a terminal growing or a runway being lengthened: `moveBlock` says "Wait until it is built"; a new building under construction moves with its nights), `moveWarnings(b, c)` (`contactStandsAt`, `joinsAStand`: contact stands that would become remote, a runway no taxiway would join to a stand; `moveCheck` puts them first in `c.warnings` and in `c.moveWarnings`, `Actions.move` returns them for the banner), `confirmKind(spend)` (`'share'` / `'keep'` / null: which of `CONFIRM_SHARE` and `CONFIRM_KEEP` a purchase breaks; never under `CONFIRM_FLOOR`), `spendQuestion(spend)` (the question for a card's button: Lengthen's two-tap confirm), `terminalLacks` ("no road (draw one to the highway)"). `Actions.fail` emits `cantBuild { tool, reason (plain), detail (with "…: N tiles"), short }`.

**construction.js** — `Construction.stage(b, dayFrac)` → null when built, else 0..1 (contracts § 3; pass `Month.dayFraction()` to move it on through the day), `nightsLeft(b)`, `list()` (everything under construction), `working(b)`, `finishAll()`; `terminalCapacity(b)` (passengers an hour: 0 before it opens, half the old size's while growing), `fireCategory()`. Nights: small terminal 2, medium 4, large 6; runway 2 / 3 / 4 by length; the rest in `BUILDINGS[type].nights` (0 = at once).

**finance.js** — `Finance.spend(kind, n)`, `earn(kind, n)` (both emit `money`), `flow(kind, ±n)` (small amounts every step, fractions kept, no event), `monthly()` → `{ upkeep, wages, staff, total, lines: { type: { count, upkeep, wages } } }` (what the airport costs a month now), `staff(b)`, `upkeep(b)`, `closeMonth()` (the night; a history entry is `{ month, in, out, income, spent, money, flights (the played day's departures), limit (the loan limit) }`), `ops(e, withPso)` (round 4 · B34: the result of running the airport in a month's books `e` — income less costs without `loan`, `refund`, `cheat`, `repay`, `build`, `land`, `systems` and `programmes`; second pass · G2: also without the owner's `grant` and, unless `withPso`, the state's `pso`; read by `Loans.earnings`, `Debt` (`outlook` passes `Finance.pso() > 0`), the Finance screen), `energyK()` (the month's temperature factor of a terminal's energy; `energyOf()` and `Invest.energy` use it). Kinds out: `build` (also desks bought), `land`, `upkeep`, `wages` (the buildings' staff), session 3 `teams` (the departments' jobs and chiefs), `it`, `licences` (all three at the night, also in `monthly()` as `teams`, `it`, `licences`, `people`), `systems`, `hiring`, `retraining`, `severance`, `drills`, `training`, `desks` (open counters, lanes, booths by the hour), `fines` (delays, diversions, the duty officer's poor stands), `interest`, `repay`; in: `refund`, `cheat`, `landing`, `pax`, `security`, `shops`, `parking`, `cargo`, `fuel`, `stands` (parking at a stand past STAND_FREE_MIN), `rent` (the brands, at the night), `loan`. The played day's own lines (`DAY_KINDS`) are also kept in `game.day.inc`.

**calendar.js** — `Calendar.of(month)` → `{ m, year }` (m 0 = January), `label(month)` → "May · year 3" (HUD), `monthName`, `season` ('winter' | 'spring' | 'summer' | 'autumn'), `winter`, `seasonDemand`, `climate(month)` → `{ temp, snow, fog, wind, light }`, `clock(min)` → "06:30".

**month.js** — `Month.update(dt)` from the main loop with real seconds; `setSpeed(i)`, `speed()`, `pace()` ('busy' | 'idle' | 'empty'), `paceInfo()` (= `Pace.mode()`, or the 'hold' mode — `Pace.res('hold', waitWhy(), 0, 1)` — while the clock waits), `held()` (round 4 · C: true while the UI has a tool, a ghost or a drag in hand — `run.hold`, reported every frame by `game.js` through `hand(on)` — no flight has ever landed and `Market.works()` says no, unless the player pressed a speed or Space — `run.holdOff`; `Month.update` then does not step), `waitWhy()` (second pass · H2: null | 'start' — a new game paused before its first tool, `run.startHold` and no speed | 'hold' | 'holdTouch' — a tool in hand, on a coarse pointer; the pace chip's only source), `hand(on)` (a change of what is in hand ends the speed's leave to run: `run.holdOff = false`), `toolPicked()` (the same, for a (new) tool picked straight from another), `slowForTask()` (a task came to the tray at a speed above `SPEED_ON_TASK`: back to it), `dayFraction()`, `now()` (the smooth minute between steps: draw with it), `night()` → the report, `dawn()`, `skip()` (a whole month at once: the rest of the day is simulated). The day runs 05:00–23:30 in fixed steps of `DAY_STEP` game minutes (`Day.step`: flights, passengers, tasks, an offer each hour); `game.clock` is the last step's minute. A game hour takes `HOUR_SECONDS[pace]` real seconds at 1× (× `AUTO_SLOW_X` on Easy with 3 tasks). Every frame it also moves the drawing: `Flights.updatePos(now)`, `Vehicles.updatePos(now)`. The night: what is still out finishes (`Flights.close`), the other `DAYS_PER_MONTH − 1` days are booked like the played one (its `inc` lines × 29), the brands' rent, the loan's interest, the month's efficiency (`DAY_WEIGHT` × the day's score + the rest × the services' level, 0.6 by hand) moves the airlines' moods (grow, cut, leave), the passengers of the month and `paxYear`, the books close (upkeep and wages), construction one night on, a brand for each terminal's first free shop place, the next month, `game.day = null`; the night shows for `NIGHT_SECONDS`, then the dawn makes the next day (`Day.begin`: the wind, the schedule, an offer when the airport works). `Day.score()` → `{ score, tasks, onTime, queues, bags, wait }` (`DAY_SCORE_W`), `Day.runTo(min)` (the tools).

**pace.js** — (session 3: the busy pace before a task only when `Systems.toTray` says it will come to the tray) `Pace.mode()` → `{ pace, why, text, n, slow }`: busy while tasks are in the tray (`why` 'tasks', or 'slow' on Easy with `AUTO_SLOW_TASKS`), when one is `PACE_LOOKAHEAD` game minutes away ('soon': an arrival about to want a stand, an aircraft about to reach its stand) and for `PACE_COOLDOWN` after the tray empties ('after'); idle while flights run ('idle'); empty with none left ('dayOver') or none at all ('empty'), and 'night' (🌙, «The night: the day's flights are over») in the night of an airport that has had flights (second pass · H2); `Month.paceInfo()` gives 'hold' (icon ⏸; the text is `PACE_WHY.start`, `hold` or `holdTouch` by `Month.waitWhy()`) while the clock waits. `text` is the HUD's English line for 🐢 / 🐇 (pass it through `tr`). `Pace.update()` sets `run.pace` / `run.paceWhy`.

**schedule.js** — `Schedule.make(dry)` → the day's flights from `game.airlines` (each airline's flights a day spread over its kind's `WAVES` (blended with a flat day by `WAVE_FLAT`), inside daylight without runway lights), `addToday(id)` (an airline accepted mid-day: its flights from `TODAY_LEAD` minutes on), `window(from)`.

**flights.js** — `Flights.get(id)`, `step(t)` (the state machine of `f.st`), `updatePos(t)`, `chargeK(f)` (× every fee: terminal kind, charge level, discount, prices), `over(f)`, `onGround(f)`, `close()`. A stand task appears `STAND_TASK_LEAD` before the arrival; an arrival takes the first free runway slot (holds, diverts after `HOLD_MAX`), rolls to a turn-off towards its stand, waits on the taxiway with no stand, taxis by the shortest path (`Taxi`), turns round, pushes back at its departure time when ready, taxis to the threshold into the wind, waits for the runway (cancelled after `DEP_WAIT_MAX`), takes off. Fees: landing at the touchdown; passengers, cargo, the stand's parking and a delay's fine (`adelay`: the airport's part beyond `ONTIME_MIN`) at the pushback; bags not sorted by then are lost.

**runways.js** — `Runways.list()`, `geo(b)`, `dir(b)` (into the day's wind), `closedWhy(b, t)` → 'wind' | 'dark' | null, `daylight()` → [sunrise, sunset], `lit(b)`, `movesHour(b)` (`RUNWAY_MOVES_HOUR`, × a large tower, hills, the valley), `capacity()` (the usable runways only), `slots(b)`, `free`, `firstFree`, `hold`, `pick(t, dep, len, st)` (round 4: `st` — the flight's stand: only a runway the taxi network joins to it, `serves`; the aircraft queued at the holding point count in a runway's load), `turnoffs(b)`, `serves(b, st)` (can an aircraft taxi between runway `b` and stand `st`, null = any stand; `Taxi.parts()`), `usable()` (the runways with a taxiway to a stand: the ones that carry flights; second pass · I5: with stands built and none on the network no runway serves — `serves` is unconditionally true only while no stand is built at all), `idle()` (the runways that work but have no taxiway to a stand), `label(b)` ("Runway 1 800 m 14/32"), `reach(len)` (round 4b · I1: how this airport can have a runway that long, ignoring rank and money — `'have'` (built or being built; also with no runway yet), `'lengthen'` (the longest can be lengthened to it, land bought), `'new'` (a new one fits elsewhere: `runwayRoomFor(len, null)`), `'move'` (fits only where a runway stands now: `runwayRoomFor(len, b)`), or null; cached per month, number of buildings and runways), `canReach(len)` (= `reach(len) !== null`; read by `Asks.feasible` and `Airlines.needsText`), `roomForAnother()` (I9: `'new'` / `'move'` / null for one more runway of any length, null at `RUNWAYS_MAX`; read by `Ranks.holdup`), `windSpells()` (the day's strong-wind spells that close a runway: `[{ from, to, rws, all, gale }]`; `Weather.tellWind` announces them ahead). `Taxi.field(key, targets, { vehicles })` (a Dijkstra distance field, cached until `run.netVersion` changes; `Taxi.parts()` — the network's connected parts, tile → part number; `Taxi.reach` caches `Runways.serves`), `path(from, field)`, `points(tiles)`, `nearest(u, v, r)`, `passable(i)`, `isRunway(i)`, `blocked(i)` (a stand's tiles are closed to all but the aircraft going to it; vehicles keep off runways). `Track.add / line / at / end / length`.

**stands.js** — `Stands.list()` → `[{ id, b, code, contact, term, bridge, u, v, hdg, tiles, entry }]` (working stands linked to a runway; contact = touching a terminal's airside, `hdg` the parked aircraft's nose), `get(id)`, `fits(st, type)` (C < E < F; a type takes its code or bigger), `free(st, f)`, `ranked(f)`, `best(f)` (the one-tap choice: its own terminal's contact stand, a jet bridge first when its airline wants one, the smallest code, the nearest), `poor(f)` (the duty officer's), `assign(f, st)`, `release(f)`, `counts()`.

**turnaround.js** — `Turnaround.begin(f, t)` at the stand (the passengers off by bridge, stairs or bus; cleaning and catering; one task "send the fuel truck and the baggage carts"), `step(f, t)` (fuel once the passengers are off and a truck is free, boarding from `BOARD_LEAD` before departure once everything is done, waiting up to `BOARD_WAIT_MAX` for passengers still in the queues), `trucks()`. `Vehicles.list()` → `run.vehicles`: each `{ id, type, flight, pos: { u, v, z, hdg }, load, variant }` (types of contracts § 6: `fuelTruck`, `bagTug`, `bagCart`, `catering`, `stairs`, `paxBus`, `pushTug`, `loader`, `gpu`); a vehicle drives from its base (the fuel farm, the baggage hall, the cargo terminal, else the terminal) along the apron and taxiways to its place beside the aircraft, stays, drives back; `pos` null before it sets out; the push tug sticks to the nose during the pushback.

**passengers.js** — the departing passengers come `PAX_ARRIVE[kind]` minutes before departure; check-in (those with bags), security (the security fee), passport control (international flights; arrivals from abroad share the booths), the shops in the free time left (`SHOP_SPEND` × `Terminal.spendK`), the car park (`PARKING_FEE` as far as its places go); arrivals wait at the claim for their carts; checked bags are sorted at `bagRate(b)`. `Passengers.wait(b, 'checkin' | 'security' | 'passport')` → minutes a newcomer would wait; a long queue makes a task (`CHECKIN_TASK_WAIT`, …) and `queueLong` at `QUEUE_LONG_WAIT`.

**terminal.js** — `Terminal.list()`, `def(b)`, `max(b)`, `ensure(b)`, `installed(b, what)`, `usable(b, what)` (half while growing), `open(b, what)`, `setOpen(b, what, n)`, `state(b)`, `hasPassport(b)`, `forAirline(id)` → `{ b, fallback }` (its own kind, else a domestic airline in an international terminal, a low-cost one in a domestic or international; an international flight only where there is passport control), `buyCheck(b, what)`, `placeSize(b, i)` ('kiosk' | 'unit' | 'big'), `brandOk`, `brandsFor(b, i)`, `spendK(b, f)`, `rent()`, `crowd(b)` → `{ checkin, security, passport, claim, airside, waits }` (people now, at most `CROWD_MAX` each: what the renderer draws). `what` is 'counters' | 'lanes' | 'booths'.

**airlines.js** — `Airlines.needs(id)` → `[{ what: 'runway' | 'stand' | 'fire' | 'terminal' | 'passport' | 'bridges' | 'cargo', need }]`, `needsText(list)`, `canCome(id)`, `typeFor(id)`, `whoComes()` → `[{ id, name, kind, needs, wait, text }]` ("Who comes if…": those that can come first; `wait`: it could come but the duty officer's share keeps the offer away — "Waiting: too many late tasks"), `whoGroups()` → `{ now, nowCount, groups, next, more }` (round 4 · D19: those that can come now, the nearest of each kind in `WHO_KIND_ORDER`, `WHO_NEXT_MAX` lines in all; second pass · J3: `groups` = [{ kind, items: [{ id, name, also, text, wait }] }] — those that can come now by kind in `WHO_NOW_ORDER`, a company's arms (`sas`, `sasLong`) as one item under the first kind with `also` the other kinds and `text` "SAS (+ Long-haul)", `nowCount` the companies), `label(id)` (J2: the name with its kind's `tag` after it, "Iberia · Long-haul", when another airline has the same `name`; any other airline: its name; used by every screen and message that names an airline), `whoComes()` items also carry `label`, `holdBack()` (round 4 · D17: null, or `{ pct, growth, offers, limit, text }` — the duty officer's averaged share against `AIRLINE_DUTY_MAX` / `AIRLINE_OFFER_DUTY_MAX`), `moodWhy(id)` (why an airline below `GROW_MOOD` is unhappy, in a few words), `flightsToday(id, month?)`, `maybeOffer()`, `makeOffer()`, `answer('accept' | 'discount' | 'no')`, `month(eff)`, `flying()`, `flightsToday(id)`, `temper(id)`, `termKind(id)`, `intl(id)`, `seg(id)`, `feeK(id)`. The first offer comes at the first dawn (or hour) the airport works: a runway, a tower, a fire station, a terminal with no warning, a stand (`Market.works()`); then at most every `AIRLINE_OFFER_MONTHS`, kept `OFFER_KEEP_MONTHS`. Accept: its flights at today's charges (from today when there is time); With a discount: one more flight, `OFFER_DISCOUNT[kind]` off every fee for `OFFER_DISCOUNT_MONTHS`, a happier start; Not now: it asks again after `OFFER_DECLINED_MONTHS`. At the night an airline above `GROW_MOOD` with demand and room grows by a flight a day (one a month); below `LEAVE_MOOD` for `LEAVE_MONTHS` (× its patience × the difficulty's) it cuts a flight, at 0 it leaves. `month(eff)` also appends the night's bottleneck line (`[res, term]` pairs) to `game.stats.shortHist` (the last 12).

**market.js** — `Market.demand()` → `{ total, seg: { dom, intl, lcc, charter } }` (departing passengers a day: `DEMAND_BASE` × site × season × growth × attractiveness × difficulty), `attract()`, `seats(seg, month?)`, `load(seg)` (a flight's load factor), `unserved(seg)`, `works()` → `{ ok, missing }`, `bottlenecks()` → `[{ res, term, hours, need, have, text }]` (res 'runway', 'lights', 'standC' / 'E' / 'F', 'counters', 'lanes', 'booths', 'terminal', 'bags'; round 4 · A4: plus `queue()` → res 'queue' / 'delay' / 'taxiHold' lines from the played day — aircraft held at a holding point, the average delay, aircraft waiting on the taxiway; round 4b · I6: plus res 'noTaxi' for each `Runways.idle()` runway — "{name} has no taxiway to a stand", no hours), `shortList(short)` / `shortGroups` / `termLabel` / `shortLabel` (round 4 · D21: the short resources grouped by terminal, `SHORT_LINE_MAX` groups, "+N more"), `unservedList()` / `unservedLine()` / `unservedByKind()` (round 4 · D20: the passengers a day no seat is flown for, by segment or terminal kind), `summary()` → `{ demand, served, seg, short, attract, line }` — `line` is the bottleneck line: "Demand 7 600 a day · you serve 900 · short of: security at 10–13, terminal space at 08–16".

**meters.js** — `Meters.stars(v)` (1..5 in halves), `updateAirlines()`, `departed(f)` (the Passengers meter and the airline's mood move a little with each departure: queues, a remote stand, lost bags, delay, the claim, the shops), `lost(f)` (round 3 · LATE: a lost flight takes at most `METER_LOST_FLIGHT` from Passengers and all the lost flights of a day at most `METER_LOST_DAY` together, by their share of the day; round 4 · A36: × `LOST_SKY_K` when `f.why` is in `LOST_SKY_WHY` — ash, wind, gale — also for the airline's mood), `flightParts(f)` (what a flight's passengers took points off for, by cause; `flightScore` is built from it and `game.day.pw` / `game.stats.pwhy` tally it), `noisePoints(houses, flights, night)` (the Neighbours points the noise costs: the runway ghost quotes it), `neighboursParts(n)` / `neighboursRaise(n)` / `why(key)` (the meters' popup: what a meter gives, the causes of its last month, how to raise it), `month(before)` → `{ key: { value, change, stars } }`.

**people.js** (session 3) — `People`: the departments (`list()`, `has(id)`, `dept(id)`, `name(id)` the department's English name, `teams()` those at level 1), their size (`traffic()` → { flights, pax, intl } a day, `load(dom, t)`, `jobsAt(dom, lv, t)` = ceil(staff × max(1, work / (per × reach))), `jobs(id)`, `jobWage(id)`, `chiefSalary(id)`, `wages()` → { depts: { id: { jobs, wages, chief } }, teams, it, jobs, total }), a department opened / a team hired / closed (`open`, `newTeam` (vetting for security, baggage and the border: `ready(id)` false until VETTING_MONTHS later), `close`, `syncIT`), the chiefs (`candidates(id)` the pair waiting, `makeChief`, `offer(id)`, `hireChief(id, i)`, `passChiefs(id)`, `perk(id, key)` — a factor (1 without a chief: absence, strike, mtbf, fix, update, fatigue, poach) or an addition (0: fast, slow, right, morale, salary, skill) —, `age(c)`, `mood(id)` −1..1 for the portrait), the played day (`absence(id)`, `away(id)` (today's, `game.day.away`), `capacity(id)` the share of a team's tasks it does itself — 1 − (away − ABSENCE_SLACK) × SHORT_K, at least CAPACITY_MIN, STRIKE_CAPACITY on strike —, `work(id, L)` → { delay, right } with skill, fatigue, morale and the chief, `striking(id)`, `canStrike`, `strike(id, why, demand)`, `strikeTarget`), the unions (`talk(id)`, `chance(id, offer)` 0..1, `answer(id, offer, auto)` → { ok, accepted, chance, strike }), freeing jobs (`laidOff(id, jobs)`, `retrained(id, jobs)`, `severance(id, jobs)`, `retrainCost(jobs)`), training (`trainCheck(id)`, `train(id)`), `updateMeter()` (Staff = morale weighted by jobs + 1 for the chief), `dawn()` and `night()` (sim/month.js). Deterministic: `rnd(key)` from the seed and the month.

**systems.js** (session 3) — `Systems`: `level(id)`, `ids()` (the services of this country: snow and de-icing only where it snows), `list()` (those at level 2–3), `rec(id)`, `def(id, lv)`, `drillOf(id)`, `down(id)` (the breakdown now or null), `itJobs()`, `licences()` (a month), `backup()` (a backup power station built). The ladder: `locked(id, lv)` → a reason or null ("Locked: rank N", "Only in countries with snow"), `check(id, lv, how)` → { ok, reason, from, to, price, hire, severance, retrain, refund, cost, jobs: { from, to }, freed, how, monthly: { from, to } } (the card's numbers; reasons also "Already at this level", "Not during a strike", "Not enough money"), `setLevel(id, lv, how)` (how 'retrain' | 'fire' for the jobs a higher level frees or a team let go), `monthlyAt(id, lv, t)`. Who does a task: `route(dom, kind, target)` → null (the tray) or { by, delay, right } — a working system; a broken one's staff as far as their drill goes (× (2 − drill) the delay, × (0.5 + 0.5 drill) the right share); a team as far as its capacity goes (vetted first) —, `roll(kind, target)` (one per flight and kind for the day, one per half hour for a queue), `toTray(kind, target)`. The month: `eff(id)` (by hand 0.6; a team towards its level's eff by its capacity and skill; a system its eff, the minutes down at the fallback's eff by the drill), `effAll()` (Day.baseEff). The played day: `dawn()` (a failed update a system, a power cut, at their minutes in `game.day.sched`), `step(t)` (repairs, the troubles due, breakdowns: DAY_STEP / (mtbf × 60 × IT's chief and morale) × trouble), `fail(id, why, minutes, t)` (an integrated one takes the other integrated ones down: 'linked'), `powerCut(t)`, `night()` → { down, drill } (the drill fades DRILL_DECAY). `drillCheck(id)` / `drill(id)`. `payback(id, traffic?)` → { dom, to, base, price, now, double } with { traffic, before, after (a month: the jobs' wages, IT, licence), saving, months (Infinity when it never saves), pays (within PAYBACK_NEVER months) } — the next system against what it replaces (level 2 against the team, 3 against 2); the chief is the same either way and left out.

**Session 4's modules** (each file's header comment has the whole contract):

- **weather.js** — `Weather.make(month)` → the day's weather, `dawn()`, `step(t)` (snow piles on the runways, the plough task, the announcement `WEATHER_TELL_MIN` ahead), `closedWhy(b, t)` (snow, a dense fog without ILS, ash), `movesK(b, t)`, `crossLimit(t)`, `lightning(t)`, `icing(t)`, `payload(type)` (heat on a short runway), `plough(rwId, t)`, `deice(f, t)`, `today()` / `outlook(month)` / `text(kind)` (the HUD and the night report), `now(t)` → the options of `Sky.draw` (snow, rain, fog, wind, windDir, storm, heat, ash, aurora), `cover()`, `snowNow()` (Shift+S).
- **events.js** — `Events.dawn()` rolls the month's event, `afterSchedule()` (a VIP or medical extra flight), `step(t)` starts and ends it, `k(what, t)` (the slow-downs: 'fuel', 'turn', 'desks'), `closedWhy(b)` (an elk, ash), `taskValid/taskDo/taskText` (the tasks 'animal', 'fix', 'child'), `peakK(month)` (Christmas, a concert, a sports final), `night()`, `next()` (Shift+E), `candidates()`, `info(ev)`.
- **ranks.js** — `Ranks.night()` (one rank a night from `paxYear`), `up(n, cheat)`, `progress()` → { rank, name, next, nextName, pax, need, share }, `need(n)` / `k()` (the thresholds scaled by the site's and the country's `rankK`, `RANK_K_WEIGHT`), `eta(grow?)` / `etaText()` (months to the next rank at today's pace; round 4 · A5: `growth()` — the growth a month of the last quarter's passengers, null when below `RANK_ETA_GROWTH_MIN` — lets the estimate go on with the growth, "…, if the growth continues"; round 4b · I7: `growth()` reads `game.stats.paxYearLog` (today's `paxYear` against `RANK_ETA_WINDOW` months ago, 3 while the log is short; null at or below `RANK_ETA_YEAR_MIN`; at most `RANK_ETA_GROWTH_MAX` 1.08; the old month comparison while the log has fewer than 4 entries, an old save's included), and `eta(grow)` starts a growing estimate from the year's average month grown over its lag), `holdup()` (a sentence: a runway with no taxiway to a stand (`Runways.idle()`: "Join it to the apron with a taxiway"); a full runway — `roomForAnother()`: build beside / on the other axis / on land you buy, or room only after a move, or none on this map — or one whose next is locked by rank; a full terminal whose next one is locked by rank — with the refit and another terminal as ways out —; a kind with no terminal: with what one costs against the money and `Loans.room()` when the money is short), `opens(n)` (the rank card's list; the `programmes` entry at `PROG_RANK`), `paxText(v)` ("27 million": a threshold in words), `news(n)` (the headline with this site's threshold in `{pax}`), `record(n)`, `records(d)`, `recordText(e)` ("2 y 3 mo · 41 min").
- **asks.js** — `Asks.list()` → the open asks with { id, text, grant, prog 0..1, progText, since }, `check(night)`, `dismiss(id)` (to the later list), `fill()`, `progress(a, o)`. Round 3 · LATE: `laterList()` → [{ id, text, grant, dismissed, since }] (UI hook: a "later" list to take from; `Actions.takeAsk(id)` → { ok, reason }), `stale` / `postpone` (ASK_STALE_*: every rank except the ids in `ASK_STALE_EXEMPT`, round 4 · D18), `endless()`, `goalN(a)` (the site-scaled number of a `scale` goal), `meterNow(g)` (the number a months-long goal is about now: "now 52 of 60"); the event `askLater` { ask }. Round 4: `gaps()` (what the smallest working airport lacks: `{ missing, building, ready, broken, parts, ok }`), `firstFlightProgress()` (the first ask's progress and its "Under construction: … · Missing: …" text), `notOpenText()` / `neverOpenedText()` (the night report's and the bankruptcy screen's reason the airport is not open), `feasible(a)` (A39: false for an ask that cannot be done on this map — the ask never opens, an open one is dropped with `{ skipped, impossible }`).
- **programmes.js** (round 3 · LATE) — `Programmes.list()`, `level(id)`, `max(id)`, `next(id)`, `cost(id)`, `check(id)` → { ok, reason }, `buy(id)` (= `Actions.buyProgramme`) → { ok, reason, cost, level }, the effects `noiseK()`, `greenPts()`, `moralePts()`, `demandK(month)`, `total()` / `totalMax()` (the owner's endless ask), `prestige()`, `info(id)` (round 4 · D23: `{ effect (what the next level does in numbers), money: { kind: 'pays' | 'never' | 'score', months?, gain? } }`); events `programme` { id, level, cost } and `title` { month, galas }. ui/programmes.js draws the block in the Finance screen's Money tab (the finance line `programmes`).
- **debt.js** — `Debt.night()` (the warning letter, the bankruptcy; the letter's `kind`: `'small'` / `'season'` / `'grace'` / `'count'` — only the last two count, a grace month is `game.debt.graced`), `months()`, `tolerated()` (counted months + the forgiven one), `limit()`, `outlook(n)` (what the coming months bring: last year's result of the same month, else the last three months' mean; `Finance.ops(e, pso)` — no owner's grants, the public-service grant counted while `Finance.pso() > 0`), `plusFrom()`, `warning()` (the money runs out within `DEBT_WARN_AHEAD` months: `{ month, label, seasonal, low, room }`), `notices()` (the night report's warnings before it happens: `runout`, `rate` at `LOAN_LEVERAGE_RANK`, `grant` before the PSO grant ends), `sellList()` (the cheapest sale that is enough first, then the biggest of the rest; second pass · G4: entries are `{ kind, id, type, name, refund, saving, loses }`, `loses` the flights a day a terminal's sale takes with it, and a sale that loses flights goes after those that lose none in both groups), the grace kind needs `room >= DEBT_GRACE_ROOM * short` (G3), `screen()` → { month, money, loan, months, tolerated, debtMonths, difficulty, checkpoints: Checkpoints.list() }. Details: SPEC.md › Кредиты и банкротство.
- **checkpoints.js** — `Checkpoints.dawn()` (the dawn's and the new rank's), `list()` (each entry also `healthy`, `cost`), `isHealthy(c)` (debt 0 and money ≥ a month's costs), `best(list)` (the newest healthy dawn, else the one with the most money), `make(kind)`, `restore(id, difficulty)` (a checkpoint, at another difficulty too), `clear()`.
- **invest.js** — `Invest.of(type, o)` → { type, name, price, income, cost, profit, now, double, need, why } (now / double: { flights, income, cost, profit, months, pays, cond, gated }), `monthsText(m)`, `perFlight()`, `unservedFlights(segs)`. Round 4 · B2/B3: `lets(type, o)` (what a building lets in: the airlines that would come because of it, `newcomers(fit)`, and whether the resource it adds is short now, `short()` = `Market.bottlenecks()`), `traffic()`, `perFlightKind(kind)`, `unservedYear(segs)` (the 12 months ahead), `whyText`, `offer(o)` (an airline offer's worth: `{ accept, discount: { flights, now, peak }, seasonal, full }`; second pass · G5: the fee follows the aircraft — the landing fee its `mtow`, the rest its seats, by the landing share of the year's income; `full` by `shortYear`: `INVEST_FULL_SHARE` of the flights count, else `INVEST_GROWTH`), `expand(b)` (a terminal's Expand: the price difference, `more` = wages, upkeep and energy a month, the payback). Second pass · G1: `shortYear(pred)` (a resource is short when the nights' lines named it in `INVEST_SHORT_MONTHS` of the last 12 — `game.stats.shortHist`, today as one more; before `INVEST_SHORT_HISTORY` nights: ever), `blocked(pred)` (the flights a day of the airlines a short resource holds back), `energy(kind, size)` (a terminal's energy a month; `cost` adds it), `lets()` returns `blocked`, `shopFlights`; `of()` has `reach` = newcomers' flights + `INVEST_BLOCKED` × blocked, the shops of the kind (`INVEST_SHOPS_SHARE`) added as flights, `at(inc, price, cost)` caps a flight-earning building's profit by `INVEST_EARN_SHARE` of `Loans.earnings()` (floor `INVEST_EARN_FLOOR`; × the traffic at double) and returns `first` (the first year's figure a month, `INVEST_RAMP`; the Development cards say "first year {money} a month"). The cards' figures are held against games by `tools/payback-check.js`.
- **meters.js** (session 4) — at the night `Meters.night()` moves Neighbours (`neighboursTarget`: the noise over homes, night flights, cars; below `NEIGH_COMPLAIN` letters, below `NEIGH_CURFEW` a night curfew `curfew()`, below `NEIGH_COURT` no new runway `court()`), Safety (`risks()`: fire category, birds, snow and ice, worn pavements, security misses; `safetyCheck()`, `closedRunway(b)`, `closedTerm(id)`, `fixText(why)`, an airprox below `AIRPROX_BELOW`) and Green (`greenTarget()`, from `GREEN_RANK`).
- **finance.js** (session 4) — the lines in `property`, `transit`, `special`, `grant`; out `energy`, `winter`, `incidents`; `energyOf()` → { gross, solar, net }, `propertyOf()` → { hotel, offices, cargo, transit, total }.
- **market.js / airlines.js** (session 4) — `Market.hubK()` (the network), `transitShare()`, `room(id, short)` (a precomputed bottleneck list; both terminals of a split airline); every happy airline with demand and room grows by `AIRLINE_GROW_SHARE` of its flights a night (`airlineGrew { id, flights, by }`), capped by its kind's max (data/airlines.js `AIRLINE_KINDS[k].max`) and the unserved seats; one without room moves to a less loaded terminal of its kinds (`Airlines.move`) or, with 8+ flights, splits (`split`, `al.term2`; event `airlineMoved`).
- **loans.js** (session 4; playtest fixes · A2: limit 30 % of the value + 36 months of earnings averaged over 12 months; Finance: Take/Repay by 10 M, 50 M, the most; the current formula is in the `loans.js` entry below) — `Loans.earnings()` (what running the airport earns a month: `Finance.ops` averaged over the last `LOAN_PROFIT_SPAN` months).
- **runways.js / turnaround.js / tasks.js / schedule.js** (session 4) — `Runways.movesNow(b, t)` (the weather's and the events' share; `movesHour` cached in `run.movesCache`); lightning pauses fuel, bags and de-icing; de-icing at boarding when `Weather.icing` (task 'deice', `Turnaround.startDeice`); the new task kinds plough, deice, animal, fix, child and (A2) board — the boarding call, `f.tr.call`, the event `boardingStart` (`TASK_ICONS`, `FLIGHT_TASKS`); the schedule respects the curfew and the heat's payload.
- **actions.js** (session 4) — `Actions.resurfaceCost(id)` / `resurface(id)` (a runway: `RESURFACE_SHARE` of its price, `since` = now; event `resurfaced`), `dismissAsk(id)`, `restoreCheckpoint(id, difficulty)`.
- **cheats.js** (session 4) — Shift+1…6 go through `Ranks.up(n, true)` (the records skip a cheated game), Shift+E `event()` → `Events.next()` (the next event now), Shift+S `snow()` → `Weather.snowNow()`.

**loans.js** — `Loans.limit()` (round 4 · B29: `max(floor × loanMul × price, min((valueShare × built + LOAN_PROFIT_MONTHS × earnings) × loanMul, loanYears × 12 × earnings))`, rounded to M; `valueShare()` = `LOAN_VALUE_SHARE_LOW` (0.2) up to rank `LOAN_LOW_RANK` (3), else `LOAN_VALUE_SHARE` (0.3); the floor is `LOAN_MIN` × (1 + `LOAN_MIN_RANK_STEP` per rank above the first), so rank 3 floors at 200 M: 100 M at rank 1 in Sweden; `DIFFICULTY[d].loanYears` 8 / 6 / 4.5), `years(extra)` (the loan, or with `extra` borrowed on top, in years of a year's earnings), `leverage()` (the loan in years of income and the rate now and at rank `LOAN_LEVERAGE_RANK`), `fell()` (how far the limit fell from its best in the last 12 months: `game.finance.history[].limit`), `income()`, `room()`, `rate()` (round 3 · BAL: `LOAN_RATE`, from rank `LOAN_LEVERAGE_RANK` × `1 + LOAN_LEVERAGE_K` per year of the airport's income (`income()`, the last `LOAN_PROFIT_SPAN` months without the loan) the loan is above `LOAN_LEVERAGE_FREE` years, at most × `LOAN_RATE_MAX_X`; second pass · G6: × `zoneK()` — 1 up to `LOAN_ZONE_FROM` (0.6) of `limit()`, rising to 1 + `LOAN_ZONE_K` (0.5) at the limit, and that at a zero limit; only from rank `LOAN_LEVERAGE_RANK`), `zoneK()`, `interest()` (a month, at `rate()`), `info()` → `{ loan, limit, room, interest, rate, years, yearsMax, fell, over, leverage }` (`rate` is the rate now), `take(n = LOAN_STEP)`, `repay(n = LOAN_STEP)`, `night()`.

**tasks.js** — the tray (session 3: `need` asks `Systems.route` who does a task: a team or a system after its delay, or the tray): `Tasks.need(kind, target)`, `doTask(id, choice)`, `oldest()`, `label(task)` → `{ icon, text, left, share, flight, b }` (`share` 0..1 of the deadline ring left), `valid(kind, target)`, `obvious(kind, target)`, `pending`, `drop(flightId)`, `step(t)`. A task's deadline is `TASK_DEADLINE[kind]` × the difficulty's `taskTime` (a game minute is a real second at the busy pace and 1×); missed, or over `TRAY_MAX`, it goes to the duty officer: `DUTY_LATE` minutes after the deadline, right only `DUTY_RIGHT` of the time (a poor stand + `DUTY_FINE`, lost bags). A service above level 0 (session 3) does its tasks itself. Round 3 · BAL: the tray also takes at most `TRAY_RATE_MAX` tasks in any `TRAY_RATE_WINDOW` game minutes (`game.day.admitted`: the game minutes of the admissions; absent in old saves) — the rest goes to the duty officer like an overflow (`st.tasks.overflow`): a bank of arrivals or a frosty morning's de-icing made 9–17 tasks in the busiest real minute (a game hour at the busy pace and 1×); with the cap the median game's busiest minute is 4–6 and the worst 10 (the games' real time did not change: the bot did not do those tasks anyway). The greet tasks: at most `GREET_DAY_MAX` a played day (`game.day.greeted`).

**actions.js** — the only entry the UI calls for a change; every call returns `{ ok, reason, cost, … }` and emits an event (on failure of a building `cantBuild`):
`Actions.place(toolId, o)` (any tool; drag tools go to `tiles`) → `{ ok, b, cost, warnings }`; `Actions.tiles(toolId, x0, y0, x1, y1)` (also `line` / `rect`) → `{ ok, count, cost, refund }`; `Actions.demolish(id)` → `{ ok, refund }` (`DEMOLISH_REFUND` of its value); `Actions.move(id, o)` (the card's Move: any building, not under construction; round 4 · C: free — `MOVE_SHARE` 0, no clearing fee, only a new embankment under a runway costs; value, age (a runway's `since`) and fittings go with it; `moveCheck(b, o)` in placement.js checks with the building's own place free; `moveBlock(b)` says why it cannot be picked up now: a runway or a terminal while `aircraftAbout()` (a flight in `MOVE_BUSY_STATES`) in the played day, a stand while its own aircraft is on it; `moveWaitsForNight(b)` → the card's "Move tonight", `run.moveTonight`, which stops the clock at the night and puts the building in hand) → `{ ok, cost }`, event `moved`; `Actions.expand(id)`; `Actions.extendRunway(id, len, buy?)` (`buy`: also buy the land the longer runway and its strip stand on); `Actions.upgrade(id, key)`. `cantBuild` carries `short` for a refusal for money. Session 3 below (**people.js and systems.js**). Session 2: `doTask(id, choice?)` (one tap; `choice` a stand id), `doOldest()` (Q), `assignStand(flightId, standId)` (a plane dragged to a stand, before it heads there), `setOpen(termId, what, n)`, `buyDesk(termId, what)`, `setShop(termId, place, brandId | null)`, `setCharges(kind, level)`, `answerOffer('accept' | 'discount' | 'no')`, `takeLoan(n?)`, `repayLoan(n?)`. Session 3: `setLevel(dom, lv, how)` (any level up or down; `Systems.check` first for the card), `hireTeam(dom)`, `buySystem(dom, how)` (the next system; how 'retrain' | 'fire'), `hireChief(dept, i)`, `passChiefs(dept)`, `answerUnion(dept, offer)` (offer a share: 0.03 = 3 %), `drill(dom)`, `drillAll()`, `train(dept)`.

**cheats.js** — `Cheats.byKey(e)` (a keydown; Shift+M, Shift+1…6, Shift+N, Shift+B, Shift+E, session 3 Shift+K `strike()` (one of the two biggest teams with tray tasks strikes now), Shift+F `breakdown()` (the first working system breaks down; needs the played day), Shift+A `levelsUp()` (every service one level up whatever the rank, free, the jobs retrained) by `e.code`) → the banner's text or null; also `money()`, `rank(n)`, `skipMonth()`, `finishAll()`, `event()` (Shift+E: no events until session 4), `offer()` (an airline's offer now; no key). Each marks `game.cheated` and emits `cheat` { text }.

**core/storage.js** — `Store.saveGame(game)` (save every few seconds and on `visibilitychange` / `pagehide`), `Store.loadGame()` → a game or null (missing, broken, another `SAVE_VERSION`), `hasGame()`, `clearGame()`, `checkpoints()` / `setCheckpoints(list)`, `records()` / `setRecords(r)`, `get/set/remove/getJSON/setJSON` for the keys of contracts § 5 (`STORE_KEYS`). A save is 6–11 k characters. **core/settings.js** — `Settings.load()`, `get(k)`, `set(k, v)` (`skyHub.settings.v1`, defaults `SETTINGS_DEFAULTS`), `difficulty()` / `setDifficulty(d)`, `sound()` / `setSound(on)`, `lang()` / `setLang(l)`.

**core/i18n.js** — `tr('English text', { params })` looks the English key up in `data/lang-ru.js` (`TEXT_RU`) and `data/lang-sv.js` (`TEXT_SV`), English when a key is missing. Plurals: a translation (or an English key) holding forms split by `|` is picked by `params.count`, else `params.n`, else the first numeric param — English and Swedish one|other, Russian one|few|many. `trIn(place, s, params)` for a short English word with two meanings ("Medium" a difficulty and a terminal size): the tables may hold it as "Medium [size]", else `tr(s)`. Sim texts with a number put it in a param, never glued (`runwayName(len)` → `tr('Runway {len} m', { len: fmtNum(len) })`). `fmtMoney(v)`: `4 700`, `35 k`, `1.5 M`, `120 M` (ru `35 тыс.`, `120 млн`; sv `35 tn`, `120 mn`), with no-break spaces. Texts from `data/` tables (building, country, site, rank names, `gives`, pros and cons) are English and passed to `tr()` by the UI.

## Numbers chosen in session 1 that SPEC.md does not give

- The start budget is `DIFFICULTY[d].budget` × the country's price level (Norway and Iceland 360 M at Medium, Spain 240 M, Greece 225 M), so a country's prices and its budget go together; the minimal airport costs 228 M at level 1 (Sweden, Finland), 274 M in Norway and Iceland, 301 M on Iceland's island (`buildMul` 1.1). On Hard (225 M at level 1) it does not fit: the player needs the loan of session 4 (SPEC's "a low-cost terminal instead" cannot help: it opens at rank 2); round 4 · C: `startLoan()` works the need out (10–20 M, with `FIRST_RESERVE` for the first months) and the Hard card and How to play name it.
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

## Numbers and choices of session 3 that SPEC.md does not give

- **A team's size follows the traffic:** jobs = ceil(staff × max(1, work / per)), work = flights a day, departing passengers or international ones (`DOMAINS[id].unit`); a system's operators reach `reach` (4–8) times further. Hence a system replaces many people only at big traffic: its **payback** (wages saved − its IT and licence) at 5 flights a day is "never" for every service, at 150 flights 5–28 months (baggage 5, turnaround 10, security 11, check-in 13, stands 28); at the mid-size airport of people-check (~20 flights) only the conveyor belts (≈ 50 months) and later the turnaround system pay within PAYBACK_NEVER (120 months).
- **Wages:** a job WAGE_MONTH 45 000 × the country's wage level × the department's wageX (union deals), IT × 1.3, a chief CHIEF_SALARY 80 000 × the traits' salary perks; recruiting HIRE_COST 20 000 a job; severance 3 months; retraining 120 000 a job. At ~20 flights a day a team for all 13 services costs ≈ 4.3 M a month (≈ 70 jobs and 13 chiefs) — the airport's income is ≈ 20 M.
- **Who does the tasks:** a team does its share `capacity` = 1 − (away − 0.06) × 2: a normal day 100 %, a July day (+15 % on holiday) ≈ 70 %, a flu wave (+12 %) ≈ 75 %, a strike 10 %; the rest comes to the tray (`st.tasks.back`). The roll is per flight, so the busy pace starts before a task that will come to the tray (as by hand).
- **Unions:** first talks 6–12 months after a department starts, then every 12–24; the demand 2–6 % (+2 with morale below 45); the offer's chance 0.1 + 0.8 k² + (union mood − 60) / 100 + the chief (k = offer / demand; 1 at the demand); refused or left 2 months unanswered → a strike at the next dawn with 70 % × trouble; low morale (< 35) 15 % a month. A strike is the played day (= the month) and ends at the night with the demand given.
- **Systems:** a breakdown every mtbf 60–120 game hours of the played day (× trouble, IT's chief and morale), fixed in 40–70 minutes; a failed update 6 % a month a system (90 min); a power cut 8 % a month (90 min, none with a backup power station); an integrated system's breakdown takes every other integrated one down. The drill starts at 100 (retrained), 50 (let go), 20 (from the hands), loses 8 a month, a drill day (150 000) brings it to 100.
- **The month's efficiency** (`Day.baseEff`) averages the services of the country (snow and de-icing only where it snows): 0.6 by hand, a team up to its level's 0.8–0.85 by capacity and skill, a system its 0.9–0.97 less the time it was down.

Not built in session 3: overtime and temps, spreading the summer holidays, IT people hired beyond the systems' need, a system's installation in nights (it works at once), chiefs' raises; snow, de-icing, birds, information, parking, maintenance and fire have no tray tasks yet (their level moves only the month's efficiency and the wages).

## Numbers and choices of session 4 that SPEC.md does not give

- **Ranks** come from `paxYear` (the passengers of the last 12 months: 0.25 / 1 / 5 / 15 / 30 M — session 4 · A2: rank 6 was 40 M as in SPEC.md) at the night, one a night; the records keep the best months and real time played to each rank by difficulty.
- **The network:** demand × (1 + `HUB_K` × (paxYear / 1 M)^`HUB_EXP`) — × 1.5 at 1 M, × 3 at 5 M, × 8.6 at 30 M — so the big ranks have the passengers to reach them; the bus and the train add `TRANSIT_ATTRACT`.
- **Airlines grow** every night they are happy (mood above their temper's low) and have demand and room: by `AIRLINE_GROW_SHARE` 12 % of their flights (at least one), to their kind's max (national 150, low-cost 120, regional 60, charter 40, network 25, long-haul / cargo / business 6 a day). Without room they move to a less loaded terminal of their kinds, or split over two (8+ flights). SAS counts Norway as home too (`homes`). A split airline joins back in its own terminal once that has room. The airlines judge the hands: the day's share of all its jobs (the tray's and the teams') that went to the duty officer (late or the tray full; `game.stats.duty`, the night's `res.duty`) is averaged with the earlier days' (`DUTY_AVG_K` 0.5: `game.stats.dutyAvg`, `res.dutyAvg`); above `AIRLINE_DUTY_MAX` 5 % no airline grows, above `AIRLINE_OFFER_DUTY_MAX` 3 % no new one asks (a newcomer is pickier). Session 4 · A2: was 10 % of the tray's tasks on the one day, which let the never-hire reach rank 3 at ≈ 13–19 flights in a lucky month; by hand five taps a minute keep the duty officer under 5 % to ≈ 9–11 flights (< 1 M). A split airline joins back only into a terminal bigger than the one it split from (`splitCap`); an airline alone in a short terminal splits instead of hopping between equal ones.
- **The loan** (session 4; the current limit formula, with `loanYears` and the 20 % share up to rank 3, is the `loans.js` entry above) lends 30 % of the buildings' value (`LOAN_VALUE_SHARE`; playtest fixes · A2: was 40 %) plus 36 months of the earnings averaged over 12 months (`LOAN_PROFIT_MONTHS`, `LOAN_PROFIT_SPAN`; was 48 over 6 — the bot borrowed up to 6 B, rank 6 now takes ≈ 7 % longer; 24 months cost 17 %; session 4 · A2 had raised 24 to 48 because ranks 4–6 waited for money with the big terminals unaffordable), at least 100 M (round 3 · BAL: 100 M at rank 1, +50 M for every rank: Hard's Iceland sat 80 months at rank 2 with the loan at its limit and the cheapest next step 55 M): a growing airport can borrow for its next terminal; at 4 % a year the interest stays small next to the fees it brings — until rank 4, from where it rises with the loan in years of the airport's income (1 year free, then + 1 × the rate a year, at most × 2.5 = 10 %), so a loan of 3–7 B on 100–500 M a month costs 4–7 %.
- **Two runways:** the tower balances the open runways by how busy each is for its movements an hour over the next half hour (`Runways.pick`); a departure's runway time counts from its own runway (crossing the other on the way no longer holds the departure runway for the whole taxi — a session 2 bug that halved a second runway); a large tower × 1.5 (`TOWER_L_X`, was 1.3); the bottleneck line counts every planned flight on the runway, cancelled ones too, so a full runway shows short and the airlines stop growing onto it.
- **The third runway at rank 5** (`RUNWAY_COUNT_RANK` [1, 4, 5]; SPEC.md opens it at rank 6) — session 4 · A2: with two runways the big games levelled off at ≈ 20 M on rank 5 (full at their peak hours) and rank 6 (40 M) came at 6–7 h or never; Arlanda and Helsinki-Vantaa fly three at ≈ 20–27 M a year. **Rank 6 at 30 M** (SPEC.md: 40 M): with the third runway the bot still took 5.7–6.7 h to 40 M — late months take ≈ 4 real minutes (the played day ≈ 1.8 min at the idle pace and a dozen build actions), and its single row of terminals runs out of room — and ≈ 5 h to 30 M; Copenhagen, Oslo and Arlanda fly 27–30 M.
- **Baggage** (session 4 · A2): a terminal sorts at its own room's rate by size (`TERMINALS[kind][size].bags`: domestic 3 / 6 / 14, international 3 / 10 / 30, low-cost 3 / 5 / 12 bags a minute) plus its share of the baggage halls and sorting systems by its airlines' flights (`Passengers.bagShare`: a split airline half in each) — the halls were shared equally, so an empty new terminal took half of them from the busy one.
- **Boarding by hand** (session 4 · A2, the information service's task `board`): at `BOARD_LEAD` before departure a flight with passengers whose departure is within `BOARD_CALL_GAP` 15 minutes of another's (airport-wide, not cargo or business) waits for the call (`TASK_DEADLINE.board` 10 min, the duty officer `DUTY_LATE.board` 12 min); about 1 in 5 departures at 10–20 flights a day, more as they grow — the hands' work grows faster than the flights. A team or system for information does it.
- **Breakdowns** (session 4 · A2): no random breakdown while a system is already down (one trouble at a time; failed updates and power cuts keep their schedule). The bot builds the backup power station once it has two systems.
- **The public-service grant** (session 4 · A2, line `pso`, `Finance.pso()`): `PSO_GRANT` 4 M a month × the price level to the sites in `COUNTRIES[c].pso` (Lapland, Finnmark, Finland's north, Norway's valley, the islands) while an airline flies there and the rank is at most `PSO_RANK_MAX` 2 — as the real remote routes are paid for. Without it Iceland's Westman Islands stayed at rank 2 for good (one domestic airline, no money for the international terminal).
- **The site's demand mix** (session 4 · A2, `SITES[site].mix`, `Market.demand`): × the country's segment shares, scaled back to the same total — coast dom 0.7 / intl 0.9 / lcc 1.4 / charter 1.8, island 0.8 / 0.8 / 1.3 / 2, valley 1.5 / 0.6 / 0.6 / 1.5, north 1.5 / 0.5 / 0.6 / 1.6; the capital as the country.
- **Fire cover** (session 4 · A2, for the fire station's card): `fireCover(b?)` → `{ r: FIRE_COVER, stations, runways: [{ id, share }], all }`, `fireCovers(x, y, b?)` — a working station reaches `FIRE_COVER` 40 tiles (2 km, ICAO's 3 minutes) from its footprint; display only, nothing in the sim depends on it yet.
- **Energy** `ENERGY_PER_PAXHOUR` 500 a month per passenger-hour of a terminal's size × the climate (heating below 15 °C, cooling above 20 °C) × the price level, less the solar fields.
- **Debt:** 6 / 4 / 3 counted months in a row below zero at the night (Easy / Medium / Hard) and the owner fires the director; the warning letter lists `DEBT_SELL_SHOW` things to sell (round 4 · B25–B27: what counts as a month in the red, the grace month, the sell list and the warnings ahead are in the `debt.js` entry).
- **Checkpoints:** the dawns of the last `CHECKPOINT_DAWNS` 3 months and the start of every rank, only the current game's.
- **Weather and events:** at most one random event a month (`EVENT_CHANCE` × the difficulty's trouble, none for `EVENT_GAP` months after one); snow closes a runway at `SNOW_CLOSE_MM` until ploughed; the weather's chances × the difficulty's `weather`.
- **people-check:** its "well under 8 tasks a minute" rule ignores strike months for the ≤ 5 limit (a strike sends the team's work to the tray; peak 6 there), and still fails at ≥ 8 in any month — session 4's faster airline growth gives ~45 flights by the second spring.
- **Hard borrows like Medium** (superseded: `loanMul` is 1.25 since round 3 · BAL, and `loanYears` 4.5 caps it since round 4; `DIFFICULTY.hard.loanMul` was 1, SPEC.md: × 0.75) — session 4 · A2: with the smaller budget, demand and patience on top the bot took 8–10 h to rank 6 on Hard and Iceland never left rank 2; now ≈ 1.2× Medium.
- **The balance** — the bot's numbers per country, site and difficulty and what pays back — is in `docs/balance.md` (`node sky-hub/tools/balance.js`). Session 4 · A2 (Medium, 30 games): rank 2 31 min, rank 3 65 min, rank 6 (30 M) 5.8 h in 15 of 30 games (the rest stop at rank 4–5: the bot's one row of terminals runs out of room), hands 2.8 tasks a minute early, the busiest minute 12 (the worst 19, was 37), no bankruptcy, each terminal kind the best somewhere (domestic in Norway's valley), the never-hire stuck at rank 2 in Sweden and just over 1 M on Spain's coast.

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
| `moved` | `{ b, from, cost }` | the card's Move: the building set down at a new place (cost 0 unless a new embankment) |
| `expandStarted` | `{ b, from, to, cost, nights }` | a terminal starts growing |
| `runwayExtendStarted` | `{ b, from, to, cost, nights }` | from and to in metres |
| `upgraded` | `{ b, key, level, cost }` | |
| `cantBuild` | `{ tool, reason, short }` | any action refused (`short`: the money it lacks, 0 for another reason) |
| `money` | `{ money, delta, kind }` | every payment and income |
| `night` | `{ report }` | report = `{ month, label, next, completed: [{ id, type, name }], building: [{ id, type, name, left }], upkeep, wages, spent, income, out, in, money, change }` + session 2: `day` (the played day: `{ score: { score, tasks, onTime, queues, bags, wait }, flights, arr, dep, onTime, offBlock, delay, airportDelay, diverted, cancelled, held, lost: { why: n }, paxDep, paxArr, missed, lostBags, maxWait, tasks, inc }`), `rest` `{ in, out }` (the other days), `rent`, `interest`, `loan`, `eff`, `pax`, `paxYear`, `meters` `{ key: { value, change, stars } }`, `airlines` `{ grew, cut, left }`, `brands` `[{ term, place, brand }]`, `offer` + session 3: `people` `{ strikeEnded, talks (new), left (chiefs), away, wages, strikeNext }`, `systems` `{ down: { id: minutes }, drill: { id: % } }`, `levels` |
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
| `levelSet` | `{ dom, from, to, how, cost, freed }` | session 3: a service's level changed (`Systems.setLevel`) |
| `cantLevel` | `{ dom, to, reason }` | refused |
| `chiefCandidates` | `{ dept, cands }` | a pair waits (a new department, a chief gone, "neither" at the dawn) |
| `chiefHired` / `chiefLeft` | `{ dept, chief }` / `{ dept, chief, why: 'retired' \| 'poached' }` | |
| `talksDue` | `{ talk }` | a union's talks wait (at the night) |
| `talksAnswered` | `{ talk, offer, accepted, chance, strike, auto }` | `strike`: one is called for the next dawn; `auto`: unanswered |
| `strikeStart` / `strikeEnd` | `{ dept, why: 'talks' \| 'morale' \| 'layoffs' \| 'cheat', demand }` / `{ dept, raise }` | at the dawn (or now: Shift+K) / at the night |
| `holidays`, `fluWave` | `{ share }` | the dawn of July / of a winter month with a flu wave |
| `vettingDone` | `{ dept }` | new security, baggage or border staff count from today |
| `trained`, `drill` | `{ dept, cost }`, `{ dom, cost }` | |
| `systemDown` / `systemUp` | `{ dom, why: 'breakdown' \| 'update' \| 'power' \| 'linked', until, by, linked }` / `{ dom }` | |
| `powerCut` | `{ saved, systems }` | `saved`: the backup power station kept the systems going |
| `weather` | `{ kind, from, to, text }` | session 4: a snowfall, freezing rain, fog, a storm, a gale or ash announced `WEATHER_TELL_MIN` ahead; round 4 · A35: kind `'wind'` — a strong crosswind that closes a runway (`Weather.tellWind`) |
| `ploughed` / `deiced` | `{ rw, minutes, by }` / `{ f }` | a runway cleared of snow / an aircraft de-iced |
| `event` / `eventEnd` | `{ ev: { id, name, icon, kind, text } }` / `{ ev, text }` | the day's random event starts / ends |
| `birdStrike` | `{ cost }` | the birds were not chased away in time |
| `rank` | `{ rank, from, cheat, opens, name, news, final }` | a new rank (session 4: from paxYear at the night, or the cheat) |
| `finale` | `{ month, played }` | rank 6: "Airport of the year", then endless play |
| `record` | `{ rank, entry }` | a new best time to a rank at this difficulty |
| `askNew` / `askDone` / `askFailed` / `askLater` | `{ ask }` / `{ ask, grant }` / `{ ask }` / `{ ask }` | the owner's asks (`askLater`: postponed to the later list) |
| `programme` / `title` | `{ id, level, cost }` / `{ month, galas }` | a grand programme level bought / the title "Airport of the decade" earned |
| `debtWarning` / `bankrupt` | `{ months, left, money, loan, sell, room, grace, kind, short, next, nextSeasonal, plus, plusLabel }` / `{ screen }` | a month closed below zero (`kind` 'small' / 'season' / 'grace' / 'count') / the director fired (game.over) |
| `checkpoint` / `restored` | `{ kind, month, rank }` / `{ id, kind, month }` | |
| `complaints` / `curfew` | `{ value, noise, cars }` / `{ on }` | Neighbours below `NEIGH_COMPLAIN` / the night curfew on or off |
| `safetyWarning` / `safetyClosed` / `safetyReopened` | `{ value, worst, fix }` / `{ what, id, why, fix }` / `{ what, id, why }` | |
| `airprox` | `{ cost }` | Safety below `AIRPROX_BELOW`: an investigation |
| `airlineMoved` | `{ id, from, to, also? }` | an airline moved to another terminal (`also`: split, its second terminal) |
| `resurfaced` | `{ b, cost }` | `Actions.resurface` |
| `boardingStart` | `{ f, stand, term }` | session 4 · A2: a departure starts boarding (sim/turnaround.js: everything done, the call made) — the gong and the gate's queue |

## The tools (Node, no browser)

- `tools/sim-files.js` — the sim's files in load order and `load({ minimal, quota, overrides })` → a `vm` context with an in-memory localStorage; `ctx.run('game.money')`.
- `tools/minimal-airport.js` — `MinimalAirport.plan()` / `build()` → `{ ok, cost, built, failed, warnings }`: a 1 800 m runway, a taxiway, an apron with 3 C stands, a small domestic terminal, a small tower, a fire station, the road from the highway, a car park on a fresh start plot (228 M at the price level 1). A plain script: load it with `{ minimal: true }` in Node, or in the browser by a `<script>` tag / the console.
- `node sky-hub/tools/mapgen-check.js [--seeds N] [--only se.capital] [--svg [--seed N]]` — every country × site × 50 seeds: the map is sane, the minimal airport fits in the Medium budget with no warning, a 2 500 m runway fits after buying land (not required on an island or in a valley: reported), determinism; `--svg` writes `docs/maps/<country>-<site>.svg`, a plan from above with a 10-tile grid. Run after changing the generator, the sites, the countries' land or the placement rules.
- `node sky-hub/tools/day-check.js [--months N] [--only minimal|bigger|countries] [--set NAME=value]` — plays months headless frame by frame at 1× (a minimal airport and a bigger one, a hands bot that reacts after 3 s and does at most 5 tasks a real minute, and an idle bot; every country's capital idle for 3 months) and prints the flights, delays, queue peaks, tasks a real minute, the real minutes of a day, the money by line, the bottleneck line and the time to the first flight; checks determinism, a mid-day save → load, a session 1 save, Hard with its loan, the tray's actions, the offer's answers. `--set` tries a constant without editing constants.js. Run after any change in sim/ or the numbers.
- `node sky-hub/tools/people-check.js [--months N] [--only rules|year|hands|teams|systems] [--set NAME=value]` — session 3: a year frame by frame on a mid-size airport (~20 flights a day) three ways — all by hand, teams at rank 2, systems where they pay at rank 3 — with day-check's hands bot; prints by month the flights, the tray's tasks a real minute and the busiest minute, the team's tasks and those back in the tray, strikes, breakdowns, Staff, morale, money, and the year's new lines; then the rules (exit 1): teams bring the busiest minute to ≤ 5 and the tray to under half of by hand, payback low never / high within 60 months, the ladder, fire vs retrain, chiefs, vetting, July, a strike, the unions, a breakdown and the drill, power cut and backup, integrated failures, the difficulty, the cheats, a save mid-day, session 1 and 2 saves, determinism. Run after changing sim/people.js, sim/systems.js, sim/tasks.js, data/domains.js, data/people.js or their numbers. Measured (session 4 · A2, with the session 4 tasks and the boarding call): by hand 4.9 tasks a real minute, the busiest 10; with teams 2.0, the busiest 7 (the strike months); 4 strikes a year with the bot's haggling; 11 breakdowns a year with the systems; money after the year 464 M by hand (a perfect player), 471 M with teams, 361 M with systems (108 M of systems not yet paid back).
- `node sky-hub/tools/placement-check.js` — 138 assertions over the rules, the reasons, lines and rectangles, warnings, nights, growth, lengthening, demolishing, upgrades, upkeep, the clock, cheats, settings and a save → load round trip. Run after any change in sim/, core/ or the numbers.
- Playtest round 4 checks (each header says what it asserts and when to run it; all exit 1 on a failure): `node sky-hub/tools/newbie-check.js` (the first minutes: free Move — also of a building under construction, the clock that waits and its leave ending with the tool, the one place that says why, `cantBuild`'s plain reason, the Hard start loan, what asks for a confirmation, the first ask's gaps, why an airport never opened), `node sky-hub/tools/flights-check.js` (59 checks: a runway no taxiway reaches, `Market.queue()` and `noTaxi`, `Ranks.growth` on `paxYearLog`, the sky's lost flights and several closed runways, hills, `Runways.reach` / `roomForAnother` / `Asks.feasible`, `extendRunway` with land, the second runway's three texts, `moveWarnings`), `node sky-hub/tools/wind-check.js [--seeds N] [--sites no.capital,is.island]` (the card's crosswind figure against the drawn days, within 2.5 points; also the second runway's figures), `node sky-hub/tools/payback-check.js [--country es --site coast --at 36 --tol 6]` (the payback cards against branches of one bot game: without a building and with a small terminal of each kind, 24 months; about 6 minutes), `node sky-hub/tools/livery-check.js [-v]` (the 95 liveries told apart, ≤ `MAX_WHITE_TAILS` white fins), `node sky-hub/tools/brands-check.js` (the brands' fields, `short`, alike signs in a country), `node sky-hub/tools/info-check.js` (stale asks, `holdBack`, `whoGroups`, the bottleneck line by terminal, the rank thresholds in words, the programmes' effects, the meters' causes), `node sky-hub/tools/money-check.js [--months N]` (paybacks, the bank's limit, the months in the red, the checkpoints, the offer's worth, the charges' mood; grows an airport with the bot, about a minute).
- `node sky-hub/tools/bot.js [--country se] [--site capital] [--difficulty medium] [--profile sensible] [--seed 1] [--months 160] [--limit 900] [--until 6] [--json] [--verbose] [--set NAME=value]` — session 4: a bot director plays one game headless at the real pace (`HOUR_SECONDS`, the night's seconds, 3 s to react, 5 tray taps a real minute, 15 s a build action) and prints a line every 6 months (rank, real minutes, paxYear, flights, lost, tasks a minute and their peak, money, loan, airlines, stands, terminals, runways, levels, meters), the ranks' real times, what it waited for (`wants`) and failed builds. Borrows what the start money lacks for the minimal airport (Hard). Stops at the `--until` rank, bankruptcy, the wall-clock `--limit` or 72 months without a rank. Profiles: sensible, donothing (builds nothing, repays nothing: must go bankrupt), nohire (no teams: must get stuck before rank 3), onlylcc / onlydom / onlyintl (one kind of terminal). `require('./bot.js').play(o)` for other tools (session 4 · A2: `o.init` — code run in the context before the game; `o.onEnd(ctx, res)` — called at the end). `--map` prints an ASCII plan of the start plot's frame at the end. A drag that comes with a placement (the paving, the land) costs `BUILD_MINOR` 5 s and a button with nothing to place (a desk, a team, a system, a drill, a loan, Expand, lights, ILS) `BUILD_TAP` 5 s instead of 15.
- `tools/policy.js` — the bot's director, loaded into the sim's context: `Policy.dawn()` answers the people, minds the money and builds by the day's bottlenecks (`Market.bottlenecks()`), the airlines' needs (`Airlines.whoComes()`), the winter, the meters and the payback of systems (`Systems.payback`); new terminals in a row along the runway (the frame's `b` = 7…), stands across the runway when the near side is full, extras beyond the highway, ILS once busy, drill days for systems below 70 %, a full-length parallel taxiway for every busy runway, a much cheaper terminal of another kind while a big one is saved for (`cheaper`), a loan only to keep paying the wages while losing money, teams before rank 3 only while the airport earns their wages. `Policy.offer(o)` answers airlines' offers.
- `node sky-hub/tools/balance.js [--quick] [--jobs N] [--limit 600] [--out sky-hub/docs/balance.md] [--set NAME=value] [--json path]` — session 4: runs the bot over every site each country offers × 2 seeds (sensible, Medium; session 4 · A2: was 6 × 5 sites, though Iceland, Finland… offer only 2–3), Easy and Hard at the capital, donothing, nohire and the one-kind profiles (the capitals and the Nordic north and valley) in parallel child processes, and writes `docs/balance.md`: the targets with PASS / FAIL, per-game tables, what pays back and what never does, what the bot waited for.
- `tools/showcase-slides.js` + `tools/showcase-saves.js` — the slides of `docs/showcase.gif` (`node --experimental-websocket tools/showcase.js sky-hub`): one bot game headless (Sweden, capital, Medium, seed 1) keeps a save at the last dawn of each rank and a winter dawn, cached in `%TEMP%/showcase/sky-hub-saves.json` by a hash of the sim; the slides load them. `tools/screenshot.js` makes `screenshot.png` from the rank-5 save (`node --experimental-websocket tools/cdp.js sky-hub/tools/screenshot.js sky-hub --limit 180`).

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

```js
// session 3 — teams, a chief, a system (rank 3), the payback
game.rank = 3; game.money += 500 * MIO;
Actions.hireTeam('stands'); People.candidates('stands');   // the pair: name, strengths, weakness, salary, look
Actions.hireChief('stands', 0);
Systems.check('turnaround', 2, 'fire'); Actions.hireTeam('turnaround'); Actions.buySystem('turnaround', 'retrain');
Systems.payback('checkin'); Systems.payback('checkin', { flights: 150, pax: 18000, intl: 5000 });

// a strike in progress (the biggest team; tasks come back to the tray until the night)
Cheats.levelsUp(); Cheats.strike(); game.people.strike; Day.runTo(12 * 60); game.day.st.tasks.back;   // or People.strike(id, 'cheat')

// a pair of candidates waiting (any department without a chief), and union talks waiting
Actions.hireTeam('checkin'); People.candidates('checkin');
game.people.depts.checkin.union.next = game.month; Month.skip(); People.talk('checkin'); People.chance('checkin', 0.02);
Actions.answerUnion('checkin', 0.02);

// a system just broken (an integrated one takes the others down), the drill, a power cut
Cheats.levelsUp(); Cheats.levelsUp(); Systems.fail('stands', 'breakdown'); Systems.down('stands'); Systems.drillOf('stands');
Systems.powerCut(game.clock); Actions.drill('stands');

// July's holidays and a winter flu wave: each department's absence today
game.day.away; People.capacity('stands');
```

What the screens read (session 3): the Ops centre `Systems.ids()` with `DOMAINS[id]` (name, icon, levels' names), `Systems.level(id)`, `Systems.locked(id, lv)`, `Systems.check(id, lv, how)` (cost and jobs before the tap), `Systems.payback(id)`, `Systems.down(id)`, `Systems.drillOf(id)`, `Systems.eff(id)`, `game.systems[id]`; the Departments `People.list()`, `People.name(id)`, `People.dept(id)` (morale, fatigue, skill, wageX, chief, vetting, union), `People.jobs(id)`, `People.wages()`, `People.away(id)`, `People.capacity(id)`, `People.candidates(id)` with `CHIEF_TRAITS[t].text`, `People.talk(id)` and `People.chance(id, offer)` (the union's answer before the tap), `game.people.strike`, `game.people.strikeNext`; Finance the new lines by `FINANCE_OUT` / `FINANCE_NAMES`, `Finance.monthly()` (`teams`, `it`, `licences`, `people`); the Staff meter `game.meters.staff`. **A chief's portrait:** `const p = PortraitArt.random(c.look.seed, c.look.country); if (p.gender !== c.look.gender) { delete p.hair; delete p.beard; } PortraitArt.draw(canvas, Object.assign(p, { gender: c.look.gender, age: People.age(c), outfit: c.look.outfit, mood: People.mood(dept) }))` — the country's looks, the chief's gender and age (the hair and beard picked again when the gender differs), the role's outfit, the team's mood.

What the screens read: the tray `game.day.tasks` with `Tasks.label(k)`; the aircraft `game.day.flights` with `f.pos` (null when not on the map) and `AIRCRAFT[f.type]`, `AIRLINES[f.al].livery`; the vehicles `Vehicles.list()`; the people `Terminal.crowd(b)` per terminal (and `f.tr` for who is boarding); the pace `Month.paceInfo()`; a terminal's card `Terminal.installed / usable / open(b, what)`, `Terminal.max(b)`, `Terminal.buyCheck(b, what)`, `b.shops` with `Terminal.placeSize(b, i)`, `Terminal.brandsFor(b, i)`, `BRANDS[id]`; the Airlines screen `game.airlines`, `game.offer`, `Airlines.whoComes()`, `Market.summary()`; the Finance screen `game.finance.cur` and `history` by `FINANCE_IN` / `FINANCE_OUT`, `game.charges`, `Loans.info()`; the meters `game.meters` with `Meters.stars(v)`; the night card the `night` report.

```js
// session 4 — a game at each rank (Shift+1…6; the records skip it)
newGame({ country: 'se', site: 'capital', seed: 1 }); MinimalAirport.build(); Construction.finishAll();
Cheats.rank(4); Ranks.progress(); Ranks.opens(5);

// an ask in progress (the HUD line), and one dismissed
Month.skip(); Asks.list(); Actions.dismissAsk(Asks.list()[0].id);

// a snowstorm closing the runway (Sweden in winter; the plough task in the tray)
Cheats.snow(); Day.runTo(game.clock + 60); Weather.today(); Runways.closedWhy(Runways.list()[0], game.clock); game.day.tasks;

// the next random event now (Shift+E), and the peaks of a month
Cheats.event(); Events.today(); Events.peakK(game.month);

// in debt with a warning, then the bankruptcy screen's data
game.money = -50 * MIO; Month.night(); game.debt; // debtWarning in the night report (report.debt)
game.debt.months = diff().debtMonths - 1; Month.night(); game.over; Debt.screen();
Actions.restoreCheckpoint(Checkpoints.list()[0].id);   // continue from a checkpoint (or at another difficulty: , 'easy')

// what a building pays back, and the meters of session 4
Invest.of('hotel'); Invest.of('terminal', { kind: 'intl', size: 0 }); Invest.monthsText(Invest.of('parking').now.months);
game.meters.neighbours; Meters.curfew(); game.safety.risks; Meters.fixText('pavement'); Actions.resurface(Runways.list()[0].id);
Weather.now(game.clock); Weather.cover();     // for the renderer
```

What the screens read (session 4): the HUD's ask line `Asks.list()`, the rank's progress `Ranks.progress()`, the rank card `Ranks.opens(n)` and `Ranks.news(n)`, the start screen's records `Ranks.records(d)` with `Ranks.recordText(e)` (each entry is an object now, not a number), the night report's `rank, debt, asks, event, letters, risks, neighbours, green, over`, the bankruptcy screen `Debt.screen()`, the pause's Saves `Checkpoints.list()`, the build cards' payback `Invest.of(type, o)`, the sky `Weather.now(t)` and the snow on the ground `Weather.cover()`, the finance lines `FINANCE_IN` / `FINANCE_OUT` with the new keys, and the event and weather icons ✊ 🤒 ⚡ 💾 🛡️ 🧳 ⛽ 🫎 🐦 🌋 ⭐ 🧒 🚑 🎤 🏆 🎄 ❄️ 🧊 🔧.

## The map and the UI (session 1 · C)

Files: `render/iso.js` (`Iso`: the camera, screen ↔ map), `render/ground.js` (the terrain in cached chunks per zoom bucket), `render/airport.js` (runways with markings, taxiways, aprons, stands, roads, fences; B's sprites cached per zoom bucket in depth order), `render/map.js` (the frame: ground, airport, ghost, lines, zones, noise mode, the night tint), `ui/screens.js` (start, pause, confirm), `ui/newgame.js` (the four steps), `ui/hud.js`, `ui/buildbar.js`, `ui/placing.js` (the ghost, the drags, the touch ✔ / ⟳ / ✖), `ui/cards.js` (the building card), `ui/sounds.js`; `game.js` wires them.

Recipes (the browser console):
- Start a game: `newGame({country:'se', site:'capital', seed:1, difficulty:'medium', name:'X', code:'XXX'}); preview=false; showGame(); startPlaying()`
- The minimal airport: load `tools/minimal-airport.js`, then `MinimalAirport.build(); Construction.finishAll()`
- Camera: `Iso.centerOn(u, v, zoom)`, `focusCamera()`, `Iso.zoomAt(f, x, y)`
- Time: `Month.night()`, `Month.dawn()`, `Month.setSpeed(0..4)`
- UI: `BuildBar.pick('terminalDom')`, `Placing.rotate()`, `Cards.open(game.buildings[0])`, `toggleNoise()`, `pauseGame()`, `resume()`, `toMenu()`, `setSound(false)`
- Screenshots: `SHOTS=desktop|phone|portrait node --experimental-websocket tools/cdp.js sky-hub/tools/shots.js <out-dir> --limit 400` (start, the New game steps, a minimal airport built through the UI, a card, noise, night, the whole map, the pause).

Known gaps after session 1: no snowy ground (the scenery tiles draw their own green ground), no fire-cover zone data (session 4 · A2: `fireCover` / `fireCovers` in sim/construction.js), records are a placeholder, runway designators assume one runway per direction (no L/R).

## The UI of sessions 4–5 (growth, hints)

- **Development** (key D, or the rank chip): `openScreen('development')` — progress to the next rank, what it opens, demand and bottlenecks, every item rank by rank (an open building picks its tool; a service level opens the Ops centre). `Development.paybackHtml()` also ends Finance's Money tab (PAYBACK_ROWS rows).
- **New rank card** (`ui/ranks.js`, `RankCard`): opens on the `rank` event when the rank went up (not in preview), after RANK_CARD_DELAY_MS; `Ranks.up(2, false)` or Shift+1…6. Rank 6 is the "Airport of the year" finale; `RankCard.data.record` comes from the `record` event.
- **Round 3 · U (UI)**: `FinanceScreen.open({ focus: 'loan' })` scrolls to and flashes `#finLoan`; `Hud.closePop()` (called by `openScreen`, `pauseGame`, `NightReport.show`); `NightReport.visible` / `dismiss()` (Enter / Space in `onKey`); the first offer's pause lives in `AirlinesScreen.updateNotice` (`holdFor` / `firstFor`, `game.offersMade <= 1`, no airlines); `Hud` season badge `#seasonBadge` + one `news` line when `Calendar.note().ahead.in === 1`; `Ranks.monthsText(m)` ("2 y 3 mo") used by `etaText` / `recordText`; `Ranks.holdup()` is '' before the first flight (`game.stats.firstFlight`); `crosswindWarning(axis)` (sim/placement.js) is '' where the axes do not differ or the site has one axis; `Checkpoints.make` also keeps the last healthy `dawn` (round 4 · B26: no counted red month and money for a month of costs, `Checkpoints.isHealthy`), and the bankruptcy list preselects it (`Checkpoints.best`). Buttons that move money are never `.default` (use `.primary`); the sticky Continue of the rank card and the HUD's ::after touch targets are in the last blocks of styles.css.
- **Owner's asks** (`ui/asks.js`): `AskLine.update(playing)` from `Asks.list()`; ✖ asks "Skip?" and calls `Actions.dismissAsk`; toasts on askNew / askDone / askFailed. Round 3 · LATE: the later list — `#laterChip` "Later: N" (under `#askLine`, shown when `Asks.laterList()` is not empty) toggles `#laterPanel` (text, grant, "Put off by the owner" / "Skipped by you", **Take** → `Actions.takeAsk`; disabled with the reason "Finish or skip one of the open asks first" while `Asks.list().length >= ASKS_ACTIVE`); a tap elsewhere or ✖ closes it. `ui/programmes.js` shows the banner "Airport of the decade: the title is yours!" on the `title` event (queued behind the gala's own line; `ui/sounds.js` plays the fanfare).
- **Debt letter:** `game.money = -40 * MIO; Month.night()`. **Bankruptcy:** `NightReport.hide(); Month.dawn(); game.money = -60 * MIO; game.debt.months = diff().debtMonths - 1; Month.night()` — the `bankrupt` event opens it; restore goes `CheckpointsUI.restore` → `Actions.restoreCheckpoint` → `CheckpointsUI.onRestored`. **Saves:** `pauseGame(); CheckpointsUI.openSaves()`.
- **Weather on the map:** Shift+S then `__hands(game.clock + 120)`; deep winter `game.snowCover = 1`; fog `game.day.wx.fog[h] = 0.95`; storm `wx.storm[h] = wx.rain[h] = 1`. Snow cover is drawn in SNOW_COVER_STEPS steps, sprites keyed `:s<step>`; the light is `Sky.light(hour, month + 0.5, Weather.lat())`.
- **Resurface:** on a runway's card once wear ≥ WORN_SHOW (`Actions.resurfaceCost` / `Actions.resurface`). **Records:** the start screen through `Ranks.recordText`.
- **How to play:** `Screens.show('help')` — six steps, keys, phone, map modes, pace.
- **First-game hints** (`ui/hints.js`): `Hints.update / start / setOn / refresh`; the build guide lights a tool with `BuildBar.hint(id)` / `show()`. Remembered in `skyHub.settings.v1` (`hints`, `hintsSeen`). Recipe: `Hints.setOn(true); NewGame.onStart({...})`. Other shot scripts call `Hints.setOn(false)`.
- **Languages:** `data/lang-ru.js` (`TEXT_RU`), `data/lang-sv.js` (`TEXT_SV`); plural forms split by `|` (ru one|few|many, sv one|other; the number from `count`, else `n`, else the first numeric param); `trIn(place, s)` for words with two meanings ("Medium [size]", "Hard [site]", "International [terminal]").
- **Screenshots:** `tools/shots-growth.js` (Development, rank card, asks, debt, bankruptcy, Saves, weather, Finance), `tools/shots-lang.js` (RU / SV, lists clipped and untranslated text), `tools/shots-hints.js` (`LANGS=en,ru`, help, pause, hints).

## Phones, short screens and touch (session 6 · C)

- **Three kinds of small** in `styles.css` (the block "session 6 · C", after the older rules): a phone in portrait (`max-width: 520px`), in landscape (`max-height: 520px`) and a short window (`max-height: 640px`, a 1024 × 600 laptop). On a short screen the build bar is compact, the offer / goals / people notice sit in a row on the right (the tray is on the left), the goals show as one chip with "+1" (a tap on its text opens both, `#askLine.open`; the desktop's own fold chip is B's), and while a tool is picked or a building placed (`body.building`, set by the loop of `game.js`) the notices and the finished tray tasks are hidden.
- **Night report** (`ui/nightreport.js`): `#nightCard` = header (`h3`, red with the owner's letter) + `.nSum` (the folded summary) + `.nBody` (scrolls; the letter first on small screens) + `.nFoot` (Finance, **Continue**: always in view). Portrait: a full-width sheet over the build bar's top, folded to header + the month's money + buttons while the tray has tasks (a tap on the header opens it; the letter never folds). Landscape: a sheet on the right over the build bar. Touch: a finger on it keeps it open (the timer only restarts for a mouse).
- **The popup of the meters and the pace** (`#hudPop`, `ui/hud.js`): a tap on the meters chip or the pace chip (both are buttons) lists the six meters with their names and stars, or the pace's reason in full; a tap elsewhere closes it.
- **Touch targets:** `@media (pointer: coarse)` gives every small button a 40 px hit area (an invisible `::after`, or real padding where a scrolling row would clip it: `.tabs`, `.finTabs`); the tab row fades where it scrolls on (`.moreL` / `.moreR`, `ui/buildbar.js`).
- **Performance** (`game.js`): the map is drawn every frame only while `state === 'playing'`; under the menu, the pause or a screen that does not cover it at `MAP_IDLE_MS`, under a panel that covers ≥ 90 % of the window not at all (the first frame of each state is drawn). `Iso.setLow(true)` after `SLOW_FRAMES_S` of slow frames is undone when the map's drawing, scaled to the full pixel count, costs less than `LOW_BACK_MS` for `LOW_BACK_S` (doubled each time the game went simple again), and by every New game.
- **Menu on a short screen** (`max-height: 620px`, width ≥ 700): `#menu` in two CSS columns, the language pill across both.

## Playtest fixes · A2 (money, seasons, hands)

- **Debt:** `Debt.night()` — the first month in the red while `Loans.room() > 0` (second pass · G3: and at least `DEBT_GRACE_ROOM` × the hole) is a grace month (`game.debt.graced`, not counted; reset when the money is ≥ 0); the letter carries `room` and `grace` and the night card shows "The bank would lend you X" with a button to Finance; `sellList()` is empty when only stands / car parks are left. Do-nothing still goes bankrupt (month 28, was 27), never-hires still stalls at rank 2.
- **Season:** `Airlines.seasonK(id)` × the airline's flights (`flightsToday`): charters by `clamp(season, SEASON_CHARTER_MIN, MAX)`, cargo not at all, the rest by `1 + SEASON_FLIGHT_SHARE × (season − 1)` within `SEASON_FLIGHT_MIN..MAX`. `Calendar.outlook()`, `note()` (this month's class and the change within `SEASON_WARN_MONTHS`), `seasonal()`, the promotion `game.promo = { from, until }` (`Actions.startPromo`, `PROMO_COST` a month, line `promo`, `seasonDemand` × `PROMO_DEMAND` while it runs). Asks count a day's flights without the season.
- **Hands:** the task `greet` (`Tasks.greets(f)`, from `GREET_MIN_RANK`): business flights, a charter group in a peak month, `GREET_DELEGATION` of long-haul and national flights, at most `GREET_DAY_MAX` (4) a day (round 3 · BAL: on the islands the business jets and charter groups made 8–15 a day, 97 % of the tray); never routed to a team or system; done by the player the airline's mood `+GREET_MOOD.done`, by the duty officer `GREET_MOOD.missed`.
- **Start money:** a site's `startMul` (the island 1.04, `buildMul` 1.05; its `mix.dom` 1.2) — `newGame` and the New game card read it through `siteDef`.
- **Night report:** "The month" is the airport's running result (no building, land, systems, loans; the building has its own muted line); lost flights by cause (`day.lost`).

## Round 2 · T2 (growth paths when space or demand caps, post-finale)

- **Runway counts:** `RUNWAYS_MAX` 4, `RUNWAY_COUNT_RANK` [1, 4, 5, 6]; `runwayCountRank(count)` (sim/placement.js) is the one place that says which rank opens the runway after `count` built ones — on a `tight` site (data/sites.js: the island, the valley) or an `early2` one (round 4: Iceland's peninsula near the capital) the second opens at `RUNWAY2_RANK_TIGHT` 3. Read by `checkRunway` ("Locked: rank N", "Four runways at most"), `Ranks.holdup`, `Ranks.opens` (a tight site's rank 3 card lists "A second runway"), ui/buildbar.js (lock text "2nd / 3rd / 4th: rank N", the banner) and the bot's `Policy.runways`. Two runways' strips may overlap (only a runway's own tiles may not stand in another's strip, and nothing but taxiways in a strip), so a valley floor takes a second runway parallel, three tiles off, or offset along the first; the bot's search (`Policy.runways`) now tries offsets along the runway (`da` ±50) and rows between the strip and the hills, 2 500 / 1 800 m when the long one does not fit, and lays its links in the columns both runways cover. `Ranks.holdup` says how to get the next runway when the rank is already open ("build a second one beside it (short, parallel or offset)").
- **Refit** (a medium or large terminal's `up.refit`, 0–`REFIT_MAX`): `BUILDINGS.terminal.upgrades.refit` (`share`: the price is `REFIT_PRICE` of the terminal's price at its size, +50 % per level already bought; `size` 1; rank `REFIT_RANK` 4). `refitK(b)` (sim/construction.js) = 1 + `REFIT_K` × level multiplies `terminalCapacity(b)` and `Terminal.max(b)` (counters, lanes, booths). The card's generic upgrade list shows it only on a medium or large terminal. Policy: `grow(b)` refits a largest terminal (or a medium one whose next size is still rank-locked) before it looks for room for another.
- **Marketing campaign** (`game.campaign = { from, until }`; absent in old saves): `Calendar.campaignOn / campaignCost / campaignCheck / startCampaign` — rank `CAMPAIGN_RANK` 3, `CAMPAIGN_MONTHS` 6, `seasonDemand` × `CAMPAIGN_DEMAND` 1.2 (stacks with the promotion), a month costs `CAMPAIGN_SHARE` 18 % of `Finance.earned()` (the last three closed months' income without loans, refunds, cheats and grants), at least `CAMPAIGN_MIN` × the country's price; paid at the night (`Calendar.night`, finance line `campaign`). `Actions.startCampaign()`; the Finance screen's Money tab has the button below the promotion's; event `campaign`. Policy: `extras()` starts one when rich.
- **Reclaim land** (tool `reclaim`, rect drag, tab Other, rank `RECLAIM_RANK` 3): `tileStep` — water within `RECLAIM_REACH` 4 tiles (Chebyshev) of an owned non-water tile costs `RECLAIM_PRICE` × `priceMul()` plus the land (`landPrice`, if not owned); `Actions.tiles` makes it `T_GRASS`, `elev` 0, owned, and books `build` + `land`; event `reclaimed`; "Too far from your land" otherwise. The terrain array is saved as it is, so old saves load. Policy: `row()` reclaims a plot's water (`Policy.reclaimFor`: passes of the tool until it is dry) when "Can't build on water" is all that stops a terminal or building.
- **LCC-only:** nothing in the rules limits a kind (`checkTerminal` counts none; placement-check asserts two low-cost terminals side by side); the bot builds several (`Policy.grow`, up to 4 of a kind). What stalls an `onlylcc` game is the low-cost segment's demand (es.capital: 14 000 a day, all seated), not terminals or room.
- **Event chains** (`EVENT_CHAINS`, data/events.js; `game.events.chains = [{ id, kind, step, month, at, raised }]`, `.seq`; absent in old saves): `Events.start` calls `chainStart` (step 0 of the event's chain: the same day `after` minutes, or a later played day in its window of hours, a seeded minute); `Events.step` → `chainStep(t)` raises the due step as a tray task of kind `chain` (target = the chain's id; `Tasks.need` skips the team/system route, as for `greet`; icon 🤝; `TASK_DEADLINE.chain` / `DUTY_LATE.chain` are `CHAIN_*`, set at the end of the tables' block of constants.js). `Events.taskDo('chain', …)` → `chainResolve(c, done, t)`: `done` (by the player) or `missed` (the duty officer, or the night: `Events.night`) moves the step's meter (`chainMeter`: airlines' moods, departments' morale, or a meter), removes the chain and adds its next step; `chainDawn` drops steps of days that never came. Chains: strike (and the handlers' strike) 2 steps, vip 2, power 2, bags 1; at most one random event a month, so 1–2 extra tasks a day.

## Playtest round 4 (2026-12-11): what the code does that the sections above do not say

The rules are in SPEC.md (the section «Раунд 4 плейтеста»); the modules' own entries above are updated. Left here: the UI wiring and the recipes.

- **The clock waits (track C; second pass · H1, H2).** `game.js` reports `Month.hand(!preview && (BuildBar.tool || Placing.busy))` each frame; `Month.held()` then stops `Month.update` (the HUD shows ⏸, `PACE_ICON.hold`, no speed lit) until a flight has landed or the airport works. `userSpeed(i)` (a speed button, keys 1–4, Space) sets `run.holdOff` when `i > 0` — until `Month.hand` sees the hand change or `BuildBar.onPick` calls `Month.toolPicked()`. The one place that says why the clock stands is the pace chip (`Month.waitWhy()`); there is no banner (`holdTold` is gone) and no `#startHold` element: `holdStart(on)` only sets `startHold` and `run.startHold`. `GameEvents` `taskNew` → `Month.slowForTask()` → the banner "A task is waiting: back to normal speed". `cantBuild` carries `{ tool, reason, detail, short }`: the banner shows `detail`, the strip hint (`Hints.strip`) compares `reason`.
- **Confirmations (`ui/placing.js`).** `question(tool, check)` returns the text of "Build for X? (N % of your money)" / "Only Y would be left" / "Demolish for good?" / (second pass · H8, with `affordable(c)`) "Build N of M tiles for X? (P % of your money)" or '' (`CONFIRM_*`, `confirmKind` in `sim/placement.js`); `questionOne(c)` asks the same for a single costly building clicked on the map (`asking.one = { tool, o }`: the ghost stays, `confirm()` places it); `asking` holds the pending drag, `#askBox` and `#confirmBar` show it, Enter → `Placing.confirm()`, Esc cancels; `Placing.confirmable` / `busy` include it. The bulldozer is a `rect` drag (`BUILD_TOOLS.bulldoze.drag`); `bulldozeInfo(c)` lists what it takes down. `ghostTip` adds the money line (`lackText`, `loanAdvice`), a terminal's `lacks`, up to `TIP_WARNINGS` warnings and `runwayAdvice` for the first runway; `ghostNoise()` feeds the noise map's legend; `render/map.js` draws the runway ghost's noise by level (`ghostNoiseOverlay`), the owned land lighter (`ownedFill`, `OWNED_LIGHTEN`) and a terminal that will not work orange.
- **Move.** `Placing.startMove(b)`; the card's `data-act="move"` / `"moveNight"` (`run.moveTonight`; at the night `game.js moveTonight()` stops the clock and puts the building in hand: `moveBlock` must still allow it). Free: the banner says "moved: free" (+ " · ⚠️ " and the first of `r.moveWarnings`: second pass · I5). The Move row is on the card of a building under construction too (H6; `moveBlock` refuses only `growing(b)`); the card's Lengthen buttons keep a two-tap state (`sureAct`, `askMap` in `ui/cards.js`, questions from `spendQuestion`) and show `extendNoiseText`; a built runway's card adds `runwayNoiseLines`.
- **First-game hints (`ui/hints.js`).** `Hints.poor(short)` (the first refusal or tool too dear this game: the loan hint with a Finance button, `focus: 'loan'`), `Hints.strip()` (the first refusal by the strip or the approach zone: move the runway) and the `rules` hint (second pass · H5: `ms: HINT_RULES_MS`, ended by the `placed`, `lineBuilt` and `moved` events or another tool — `cur.toolAt`; two lines on a phone); `PER_GAME` ids are shown once a game and not stored in `hintsSeen`. On a phone (`phone()`) the hint is `.veiled` while the ghost's tip, a ghost being placed or the banner shows, and an event hint's `until` does not run meanwhile (H4); the `poor` hint ends with `LOAN_LATER` off a phone. `Screens` `renderHelp()` writes the Hard loan line (`#helpLoan`, `startLoan` for the shown country).
- **HUD (`ui/hud.js`).** `windRose()` draws `#wind` (SVG, rewritten only when the wind, the runways' closure or the rose changes); the red "Runway closed by crosswind" part and its tip come from `Runways.closedWhy(b, now) === 'wind'`; `moneyChip.low` when money < `Finance.monthly().total` (counted every 3 s); the meters' popup opens a meter's `Meters.why(key)` by a tap on its row (`popMeter`).
- **Other screens.** Build bar: terminal buttons carry a third line `👥 N` from `Market.unservedByKind()` (once a second, Terminals tab, after the first flight), runway buttons `⚖️ court` below `NEIGH_COURT`. Finance: "Result of running the airport", the second chart line, the "Estimate" column until `FINANCE_ESTIMATE_DAY`, `Loans.info()`'s years and `fell`, the programmes block (`ui/programmes.js`) above the paybacks. Airlines / Development: `Airlines.whoGroups()`, `holdBack()`, `Market.unservedLine()`. The Airlines screen (second pass · J3, J4): the filter chips by kind (`filter`, `data-kf`, when more than `AL_FILTER_MIN` fly here), the logos as `canvas.logo[data-lv]` painted by `paintLogos()` after `innerHTML` (`EmblemArt.logo`; the offer notice keeps one `<img>` through `logoImg`), `Airlines.label` for every name. The terminal card's brand picker (J5): `pickKind` and the `data-act="bkind:…"` chips (`BRAND_KIND_NAMES`), rows with the sign, the name, "rent {rent} · spend ×{k}" and `BRAND_FIT_NAMES`; `SIZE_NAMES` kiosk / unit / big place. Development: "first year {money} a month" from `Invest.at().first`; `Runways.reach` for a runway length's note. Night report: `report.notices` (`Debt.notices()`), `report.notOpen` (`Asks.notOpenText()`), `letterText(L)` by the letter's `kind`.
- **Recipes.**

```js
// the Hard start: the loan the smallest airport lacks (10–20 M), by country and site
startLoan('se', 'capital', 'hard');          // { cost, budget, short, loan }
// the clock that waits: a new game, a tool in hand
newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' }); Month.hand(true); Month.held();   // true until a speed is pressed
userSpeed(2); Month.held();   // false …
Month.hand(false); Month.hand(true); Month.held();   // … until the hand changes: true again; Month.waitWhy() → 'hold'
// a bank at its limit, then a red night (the letter's kind: 'small' | 'season' | 'grace' | 'count')
Loans.info(); game.money = -40 * MIO; Month.night(); game.debt; Debt.sellList();
// a runway closed by a crosswind, and the figure on its card
Runways.windSpells(); crosswindClosed('x'); crosswindClosed('x', ['x', 'y']);   // node sky-hub/tools/wind-check.js compares it with the drawn days
// what a building would pay back, and why not
Invest.of('standC'); Invest.of('runway', { len: 2500 }); Invest.expand(Terminal.list()[0]);
// why an airline holds back, who comes next, what the bottleneck line says
Airlines.holdBack(); Airlines.whoGroups(); Market.unservedLine(); Market.summary().line;
```
