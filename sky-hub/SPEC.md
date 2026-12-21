# Sky Hub — SPEC

> The Russian original is in [SPEC_RU.md](SPEC_RU.md); this English file is the source of truth and the Russian copy is not kept in sync.

The spec of the game `sky-hub`. The repository's general rules are in the root `SPEC.md` and `AGENTS.md`; this file covers only this game.

> **Status (2026-12-04): all five sessions are done — the game is playable from an empty field to the "Airport of the year" in three languages; the balance report is docs/balance.md, the stages are in docs/showcase.gif.** The decisions taken are at the end ("Decisions"); what the playtest rounds 4–6 changed and why is in `spec/playtest-*.md` (the last is round 8, 2026-12-16). All numbers are a first draft; the final values will be in `constants.js` and `data/` after balancing with the bot.

## The spec's files

This file holds the game's core: the idea, the start of a game with the countries and the sites, time, the meters, difficulty, controls, sound, cheats, saving, languages, the files, the work plan and the decisions — read it in full before any change. The large parts by area live in `spec/`; **read the ones the task touches, in full, before changing anything there**, and keep them in sync with the code like this file. A new rule goes into the file of its area; a new playtest round's "what was changed and why" goes into a new `spec/playtest-*.md`.

| Working on… | Read |
|---|---|
| the map and its land, the surroundings, buying land, construction, the placement rules, a building's price and size, runways, taxiways, aprons, stands, roads, a terminal's kind and size | [spec/building.md](spec/building.md) — sections "Map", "Building: free-form construction" ("Placement rules", "What can be built"), "Terminals: 3 kinds × 3 sizes" ("Kinds", "Sizes") |
| demand, the airlines and their offers, flights, the services by hand, staff, chiefs, systems, breakdowns, random events, weather | [spec/operations.md](spec/operations.md) — sections "Market, airlines, flights", "Hands, people, automation", "Events and weather" |
| money, the starting budget, income, expenses, charges, loans, bankruptcy, payback | [spec/economy.md](spec/economy.md) — section "Economy" ("Money", "Starting budget", "Income", "Expenses", "Loans and bankruptcy", "Payback") |
| the ranks, the owner's asks, the grand programmes, the finale | [spec/growth.md](spec/growth.md) — section "Airport growth: ranks and the owner's asks" |
| a screen, a panel, a card, the HUD, the build bar, the tray, Money, Services, the Grand programmes, Development | [spec/screens.md](spec/screens.md) — section "Screens" |
| the bot, the balance targets, a check in `tools/`, browser shots | [spec/testing.md](spec/testing.md) — section "Testing and balance" |
| why something was changed in a playtest round | [spec/playtest-4.md](spec/playtest-4.md) — round 4 and its second iteration (tracks A–J: the first minutes, runways and wind, money, what the game tells, airlines, brands; time and the beginner); [spec/playtest-5.md](spec/playtest-5.md) — round 5 (groups: 1 the invented airlines removed, the pick, the bridge, the phone caches; 2 money and fuel; 3 building and connections; 4 the picture, the surroundings, vehicle routes; 5 the Russian wording); [spec/playtest-6-ui.md](spec/playtest-6-ui.md) — round 6 · groups 1–4 (interface fixes and the camera, notifications and sounds, prices, reasons and benefits, the grey phone picture); [spec/playtest-6-game.md](spec/playtest-6-game.md) — round 6 · groups 5–8 (bulk buying and advice, brands and airline offers, land and terrain, the technical service); [spec/playtest-7.md](spec/playtest-7.md) — round 7 (the interface rules of `docs/game-ui.md` applied: group A clear bugs — the keyboard default, the sound call, stale data texts, put-off asks paid at the night, Russian wording, the night report's money; group B hiring the first team — the Ops centre at ranks 1–2, every way to step 1 of the busiest service, the asks folded with ✖ and their detail with Show me and Give up, hints seen after 3 s and one window at a time; group G show a thing when it can matter — the build bar's later tools behind one chip, the runway tools after the first runway, Finance's empty tabs and the programmes, the first offer as one deal, Development's "Rank N opens", Airlines' later kinds, the start on the Terminals tab and its clock; group В the menus regrouped — 🪙 Money without tabs, 👷 Services (the Ops centre and the Departments in one list, the ones that need you first), the Grand programmes' own screen, the pause without Finance, the keys F and S; group Д+Е the order of the screens and the bottlenecks to read — the terminal card's one best action, one buy button on every card (Buy all / 10 / 1 by the money), "#2" in every mention, the build panel's verdict first, the advice's scoring, Development's header and its one bottleneck block, tables for the offers, the charges and the neighbours, "< 1 k" and rounded counts, the night report's money first, the phone's build bar folding, the tray's short form; group Ж+З one wording, refusals with the way out, notifications — one helper for "opens at rank N", money short and durations, every building takes its ground (buy, level, fill) with the click, typed ranks from the data, Hire's and Train's effect, the diversion summary, the failure line in the past tense, the curfew chip, the pace chip's ✋, "ILS (landing in fog)", the phone's asks folded under a card; group К houses and the meters — Buy houses takes any house, every meter's parts with their points and "To raise it" buttons to the place, the night report's links to them; group М the Load map mode — every building's load at the busiest hour in % (terminals, runways, stands, car parks, the fuel farm, baggage, the tower) from one home, `sim/load.js`, shared with the terminal card and Development's bottleneck rows; Queues shows only the queues; group Л system failures — every system's breakdowns a year and last failure, an integrated one's "stops N services at once", a team's strike risk, the drill's shorter outage, 💾 Backup servers that keep an integrated failure to its own service, one line, card and chip for a shared failure, the advice and the bot buying it when it pays; the final pass — the terminal advice names the empty or booth-less terminal of its kind instead of "build another", the backup offered by one rule and not billed without systems, the first ask's sixth step (the first flight), Show me to the first missing part, one window at a time on the phone); [spec/playtest-8.md](spec/playtest-8.md) — round 8 (the stands and the terminals: the apron at a terminal's edge opened by its size, no aircraft at a terminal still built, the offers held back by full stands, airlines leaving a short terminal, the car parks' drivers, the meters' pop-up under the alert on the phone); [spec/playtest-9.md](spec/playtest-9.md) — round 9 (the findings of four test agents after round 8, a plan in five groups — group 1, the logic bugs, done, with the speed that comes back after the tasks; group 2, the wording in EN, RU and SV, done; group 3, the newcomer's clarity, done; group 4, layout and graphics, done; group 5, balance, done, with what was left listed there); [spec/playtest-10.md](spec/playtest-10.md) — round 10 (the owner's phone notes: a finger scroll over the pictures of New game and every step at its top, the fire trucks drawn as many as bought, Buy 1 always first, Demolish without ⋯ More, a card that does not jump, a drag from a Load label pans the map) |
| what is still to do from the last playtest | [spec/playtest-9.md](spec/playtest-9.md) (round 10 is done: [spec/playtest-10.md](spec/playtest-10.md)) |
| the session plan, the tracks, who owns which file | [spec/plan.md](spec/plan.md) |
| shared ids, coordinates, building sizes, the drawing API | [spec/contracts.md](spec/contracts.md) |
| the code as built: state, sim functions, recipes for debugging | [spec/code.md](spec/code.md) |

A code comment or a line of the spec that names a section of `SPEC.md` ("SPEC.md › Screens", see "Playtest round 6 · group 2") finds it here or, through the table above, in its file of `spec/`: the sections kept their names when they moved.

## Idea

An economic strategy game about an airport the player builds from scratch. At the start the player picks a **country** and a **site** (near the capital, on the coast, on an island, in a mountain valley, in the north), gets a **starting budget** and an empty plot: field, forest, water, mountains, a road to the town. From there everything is up to the player: where to lay the runway and in which direction, which terminals to build and where, which airlines to invite, whom to hire, what to automate, when to take a loan.

There is no story or plot: this is a **free-play game** with continuous time. The direction is set by the **airport ranks** (from an airfield to a world hub), where each rank opens new buildings, terminal sizes, systems and airlines, and by the **owner's asks** (optional goals with a reward).

The heart of the game is three kinds of terminal in three sizes: **domestic**, **international** and **low-cost**, small, medium and large. Each kind brings its own flights, its own passengers and its own money, and each has its own requirements. What kind of airport comes out — a quiet domestic one for business travellers, a resort low-cost base, or an international hub with long-haul flights — is the player's decision.

What keeps the player hooked:

- **A living airport that is pleasant to watch.** Planes land, taxi, turn around on the stands and push back; fuel trucks and baggage carts run about; queues grow and melt; in winter the snow ploughs come out, in summer crowds of tourists fill the resort. Everything built is seen at work.
- **Freedom to build.** There is no ready plan: the player decides where the runway, the terminal and the car park go, and pays for the mistakes (noise over the town, crosswind, a terminal with no room to grow).
- **Real choices without a right answer.** An expensive international terminal that takes long to pay back but brings long-haul flights and duty free — or a cheap low-cost one that fills with crowds quickly but pays pennies per landing. Your own fire team or a loan for a second runway. People or a system.
- **Hands are a resource too.** While the services are not hired, the player puts planes on the stands, sends the fuel trucks and opens the check-in counters by hand. When there are many flights, the hands cannot keep up, and the first hired team feels like relief.
- **Different countries, different games.** Snowy Scandinavia, the hot resort Mediterranean with its huge summer, a windy island: each has its own demand, climate and tasks.
- **Short sessions.** The game saves all the time; a phone that closed in the middle of a day continues from the same place.

Who it is for: a child of 10 or older who reads well, and an adult. The child plays from the map and the tray; the adult opens the finances with payback, charts and a comparison of investments.

## How the game differs from an ordinary "builder"

- It is an **economy**, not decoration: every building has a price, a monthly upkeep, staff and a measurable benefit. Nothing useless can be bought.
- **The airport as a system:** capacity is set by the narrowest place — runway, stands, check-in, security, passport control, baggage. The game always says where the bottleneck is.
- **Time is continuous**, with no missions or stages: month after month, as long as the player is interested.

## Starting the game

The "New game" screen has four steps, each on one screen, with a **Back** button; each step, forward or back, opens at its top, and a finger scrolls the list over the pictures as over the text (round 10):

1. **Country** — cards with a flag, a picture of the landscape, the climate and one line on what makes the country special; the badge "Good for a first game" on Sweden and Spain and "A tougher start" on Iceland and Greece (the `first` field in `data/countries.js`: `easy` / `tough`, the others have none).
2. **Site** — the sites of this country, each with a map preview on top and a line of pros and cons. The **Another map** button regenerates the map of the same site (a new seed). The badge of a hard site is "Tricky map" (the `hard` field in `data/sites.js`; it used to be "Hard", which people confused with the difficulty), the hint: "A trickier map than the others, at any difficulty level".
3. **Difficulty** — Easy / Medium / Hard (remembered). Where the starting money is slightly short of a minimal airport (for now only Hard: 10–20 M by country and site), the card says: "You will need a loan of about N before the first flight" (`startLoan` in `sim/placement.js`: the price of the minimal airport `MINIMAL_AIRPORT` + `FIRST_RESERVE`, 10 M for the first months of upkeep, minus the starting money, rounded up to `LOAN_STEP`; the same figure is a line in "How to play" for the country of the airport you open). Second iteration · G6/H9: the card adds "Later you will borrow much more for the next terminals: the bank lends by what the airport earns, up to {y} years of it" (the first loan is only the beginning: the bot borrows 190–200 M by rank 3), and "How to play" and the "poor" hint carry `LOAN_LATER` ("Later you will borrow more: the loan has a ceiling set by your years of earnings."; the hint on a phone does not have it).
4. **Name** — the airport's name (a random one is offered by country and site, it can be changed) and a three-letter code for the board (offered from the name).

Then the game starts: an empty plot, a road to the town, the starting budget, the first owner's ask ("Open the airport: build the basics and receive the first flight" (the order in which the game asks to build: terminal, an apron with stands next to it, runway, taxiway, road, tower, fire station — round 5 · group 3): the bar shows how many parts are ready, and the caption names what is being built, what is missing, and what is built but does not work: "Under construction: runway (2 nights) · terminal: no road (draw one to the highway) · Missing: tower, fire station" — `Asks.gaps()`, `firstFlightProgress()`; the long "Missing: …" line wraps inside the ask pill under the progress bar instead of running past the edge (`.askProg small.long`); the fuel farm ask ("Get your first fuel truck…") opens as soon as the airport works (`Market.works()`, the `when:'works'` field in `data/asks.js`) and takes a free slot, and when two are taken, the slot of the last ask without progress, except the first, see "Playtest round 5 · group 2"). **A new game is paused until the first building is placed (or a speed is pressed; round 7 · G: it was the first tool taken, and a tool put back while browsing the tabs let the clock run with nothing built), and after that, while a tool, a ghost or a drag is in the hand and the airport does not work yet (there was no flight and `Market.works()` says "no"), the clock stands** (`Month.held()`; `game.js` reports every frame what is in the hand, through `Month.hand(on)`): a month of construction costs 3–4 M of upkeep, and a newcomer needs half a minute for one action. The clock is released by a speed button, the digits 1–4 or Space (`run.holdOff`) — **but only until the tool or ghost changes**: `Month.hand` (what is in the hand changed) and `Month.toolPicked` (a tool is chosen, including another one right away) reset `holdOff`; before, the release lasted the whole game, and the nights went by in 20 s under every next tool (second iteration · H1). The reason for the stopped clock is given **only by the pace chip in the HUD** (`Month.waitWhy()` → `'start'` / `'hold'` / `'holdTouch'`, `PACE_WHY.start|hold|holdTouch`: "Paused: pick a tool below and build, the clock waits for you", "Time waits while you build: press a speed or Space to let it run", on a phone without Space — "…tap a speed to let it run"; the ⏸ icon): the "The clock waits…" / "The clock runs now…" banners and the bottom bar `#startHold` are gone, and while the clock waits, no speed in the HUD is highlighted (H2).

### Countries

Six countries at the start, with different climate and demand. A country sets: the climate by month (snow, heat, fog, wind), the wind rose, the demand mix (domestic / international / low-cost / charters), the seasonality, the level of wages and prices, the national airline, the local shop brands, the look of the landscape (trees, houses, colours).

| Country | Climate | Demand | Special | Wages and prices | Sites |
|---|---|---|---|---|---|
| Sweden | cold snowy winters, light summers | business flights at home and to Europe | snow and ice are the big winter task | × 1 | near the capital, coast, north |
| Norway | wind, fog, snow, mountains | a great many domestic flights | short runways in the mountains, crosswind | × 1.2 | near the capital, mountain valley, north |
| Finland | the snowiest and the coldest | transit to Asia (long-haul flights), winter charters to the north | long-haul transit, a Christmas peak in the north | × 1 | near the capital, north |
| Iceland | wind, storms, mild winter | transfers across the Atlantic, tourists | very strong wind; a rare event — volcanic ash | × 1.2 | near the capital (peninsula), island |
| Spain | hot summer, mild winter | resorts, low-cost airlines, a huge summer season | heat, a summer peak × 2, queues of tourists | × 0.8 | near the capital, coast, island |
| Greece | hot dry summer | islands, charters, summer × 3, quiet in winter | strong seasons: in summer nothing is enough, in winter it is quiet | × 0.75 | near the capital, island |

### Sites

A site sets the shape of the map and the conditions. The map is generated from the seed, the country and the site.

| Site | Map | Pros | Cons |
|---|---|---|---|
| **Near the capital** | a plain with fields and forest, a town on one side, a highway | the biggest and steadiest demand, business travellers, plenty of room | land is dear, the neighbours are close (noise); the highway and the train are needed early |
| **Coast** | land on one side, sea on the other, resort towns along the shore | resort demand, low-cost airlines and charters | seasons; a runway towards the sea can be extended only on a costly embankment |
| **Island** | an island surrounded by sea, a town in the harbour | tourists, few neighbours | little room: a long runway only on an embankment into the sea; everything comes by sea (building costs more) |
| **Mountain valley** | a narrow valley between mountains, a river | ski season demand in winter, domestic flights | a runway only along the valley, its length limited, wind and fog, a harder approach (fewer flights an hour) |
| **North** | tundra or taiga, lakes, a small village | cheap land, all the room you want, almost no neighbours | small demand, heavy snow, short winter days; northern lights charters and cargo |

## Time

**A played day is a month.** Each month the game plays out one full day (from 05:00 to 23:30), flight by flight: aircraft land, passengers go through the terminals, the player works by hand. Then comes the **night**: the other days of the month are counted as a summary in a few seconds (construction goes on, money comes and goes, people, the airlines' offers), and the next month begins.

- **As the day went, so went the month:** the result of the played day (tasks in time, delays, queues, lost baggage) sets half of the month's efficiency (`DAY_WEIGHT` 0.5). A badly played day, or an airport left on manual control, loses money all month.
- **The pace adjusts:** while the player has tasks in the tray, time runs slowly (a game hour ≈ 60 s at ▶); when there is nothing to do, fast (a game hour ≈ 4 s); a month of construction without flights passes in seconds. The more the airport runs by itself, the faster the months go: automation saves the player's own time. The icon says which pace and why: 🐢 there are tasks or they are about to come, 🐇 nothing to do, 🌙 the day's flights are over or it is the night of an airport that has already had flights (`Pace.mode()`: `why` 'night', "The night: the day's flights are over" — the night used to read as "No flights yet"), ⏳ no flights yet, ⏸ the clock waits for the builder (a new airport, a tool in hand: see "Starting the game"; `PACE_ICON` in `sim/pace.js`). A task appearing in the tray at a speed above 1× resets the speed to 1× (`SPEED_ON_TASK`: at 4× a task's time limit is under two real seconds, and it goes to the duty officer) with the banner "A task is waiting: back to normal speed". **Round 9 (the owner: "the speed keeps falling to 1× and does not come back"): the speed it had comes back once the tray is empty** (`run.speedBack`, `Month.speedBackCheck()` every frame; the banner "The tasks are done: back to 4×"); a speed the player picks meanwhile cancels it, a pause only makes it wait.
- Speeds ⏸ · ½ · 1 · 2 · 4. Pause at any time; the big screens (Finance, Departments, Airlines, Development) pause the game while they are open.
- Construction is measured in **nights** (= months): "Ready in 3 nights". A small terminal takes 2 nights, a large one 6.
- The months go round the year: winter with snow, the summer season, the Christmas peak, staff holidays in July. A year is 12 played days, so every year is lived through with all the seasons.
- The HUD shows the airport's month and year ("May · year 3") and the clock of the played day ("07:40", at night 🌙): they show the peaks of flights.

## Meters

- **Airlines**: the average mood of the airlines over their flights. Low: flights leave.
- **Passengers**: 1–5 stars: queues, walking, shops and food, places to wait, lost baggage, delays, the road to the airport. Low: people choose another airport, less shop income.
- **Neighbours**: noise over their houses (stronger at night), cars on the roads, jobs. Low: complaints, a limit on night flights, the court does not let a new runway be built.
- **Staff**: the morale of the departments. Low: sick days, strikes, mistakes.
- **Safety**: fire category, birds, snow and ice, worn surfaces, security misses. Below `SAFETY_MIN` a runway or a terminal closes until fixed. There are no crashes in the game: a serious case is an "airprox" with an investigation that costs time and money.
- **Green score** (from rank 4): energy, fluid, the solar field, the share of the train and buses.

The meters popup in the HUD (round 4 · D44; tap on the meters chip): stars go in halves (4 ★ is 69–81), a tap on a row expands what the meter gives, the reasons for last month ("last month: delays −12, queues −5", `Meters.why`, `flightParts`) and "To raise it: …"; for "Airlines" the most unhappy one is named and why, for "Neighbours" a breakdown "Noise −X, cars −Y, jobs +Z" and a list of actions (houses under the noise from rank 3, a bus stop, the train, noise insulation from rank 5). Below `NEIGH_COURT` the runway buttons say "⚖️ court", and the night report writes "Below 30 the court forbids a new runway"; the neighbours' letter in the report has the same breakdown and actions. "Efficiency" in the Ops centre is explained ("how well the services do their work, on average …"), for the services at the by-hand level "tasks a day by hand: ≈ N" is shown (where to start handing over), and the chip "Done for you: N" expanded into a list of services (round 7 · Д+Е: that chip is gone from the HUD — the tray keeps only the alert chips; the teams are on the Services screen). The neighbours' breakdown reads "🔊 noise −X · 🚗 cars −Y · 💼 jobs +Z · 🚌 bus or train +W" (`Meters.neighboursParts`), the same in the night report.

**Round 7 · К: every meter says what it is made of and how to raise it** (`Meters.explain(key)`, the owner: "it is unclear how to influence Safety; check the other meters too"). A meter opened in the pop-up shows, from the top: **To raise it** — up to `METER_RAISE_MAX` (4) buttons, the actions of its worst part first, each opening the place of the act (a build tool picked, a building's card, the Services row at its step, a map mode, the grand programmes); one grey line for the nearest action a later rank opens ("🔒 Buy the houses under the noise — rank 3"); then a small table of its **parts with their points** (− takes off, + adds), the worst first; a note; what the meter does. The parts are the sim's own terms: **Airlines** — delays, remote stands, lost bags, a terminal not of their kind (the played day's departures, `game.stats.awhy`), the fees, the services' work (−`MOOD_EFF[1]` × (1 − efficiency)); **Passengers** — queues, delays, remote stands, lost bags, the baggage claim, missed flights, + shops (`game.stats.pwhy`); **Staff** — tiredness, pay deals and training, chiefs, the staff academy (weighted by the teams' jobs), the lowest team named; **Neighbours** — noise over N houses, cars, + jobs, + bus or train; **Safety** — every risk, zeros too: fire category have/need, birds, snow and ice (snow countries), worn runways, security misses, and what a closure has shut; **Green** — solar, transit, glycol recovery, the programme, − energy. The actions: fire trucks on the fire station's card ("category 6 → 7"), Resurface on the oldest runway's card (once its card offers it), the next step of the birds, snow, maintenance, security, baggage service ("Hire a team: Birds", "Birds: Bird radar"), the snow depot's ploughs, More desks on the terminal with the longest queue, Stands at the terminal, Lower the fees on a terminal with high fees, the terminal kind an airline lacks, a chief / Train / the union's talks for a team, Buy houses, the bus stop and the railway, solar fields, See the noise or the bottlenecks on the map, the programmes. The night report's meters and its Safety and Neighbours lines ("How to raise it ▸") and the alert chip of a Safety closure open the same row. `tools/meters-check.js` checks that every part that takes points has an action whose place exists.

## Controls

- **Touch** (like maps on a phone, no joystick): tap — select, build, open a card; drag — taxiways, roads, apron, land purchase; dragging an aircraft from the tray or from the map onto a stand; otherwise — pan; two fingers — pan and zoom; long press — a card. Start and Continue turn on fullscreen on a phone.
- **Computer:** the mouse as touch; the right or middle button and the arrows — pan, the wheel — zoom. Keys by position (they work in the Russian layout): **Space** pause, **1–4** speeds, **B** build, **R** roofless, **N** noise, **F** money, **S** services (from rank 2), **A** airlines, **D** development, **Q** the oldest task, **Esc** back / pause. In a menu the arrows move the focus, Space / Enter press a button. While the airport has not earned and a tool is in the hand, Space and 1–4 do not pause but release the clock; while the question "Build for X?" is on screen (or the ghost waits for ✔), Enter is ✔, Esc is ✖.

## Difficulty

| | Easy | Medium | Hard |
|---|---|---|---|
| Starting budget | × 1.5 | × 1 | × 0.75 (the minimal airport does not fit: a loan of 10–20 M is needed, see "Starting the game") |
| Loan limit (`loanMul`) | × 1.5 | × 1 | × 1.25 (round 3 · BAL: was × 1) |
| Loan ceiling in years of annual profit (`loanYears`, round 4) | 8 | 6 | 4.5 |
| Demand growth | × 1.1 | × 1 | × 0.9 |
| Airlines' patience | × 1.5 | × 1 | × 0.7 |
| Sick days, strikes, breakdowns | × 0.6 | × 1 | × 1.4 |
| Weather | milder, rarer | usual | harsher, more often |
| Deadlines of tasks in the tray | × 1.5 | × 1 | × 0.75 |
| Counted months in the red before the dismissal | 6 | 4 | 3 (plus one forgiven while the bank can lend at least half of the hole) |
| Auto-slowdown at 3 tasks in the tray | on | off | off |

Chosen on the start screen, in "New game" and on the bankruptcy screen (the current one is selected); remembered (`skyHub.difficulty`). A game runs on one difficulty.

## Sound

Synthesised (Web Audio), through one shared volume control: jet and propeller engines by distance and scale, a gong before an announcement, the terminal's hum that grows with the crowd, baggage belts, snowploughs, the fire siren, coins in the night report, a chord when a system starts and two soft low notes (0.4 s) when it breaks down, a fanfare for a new rank (the sad trombone is the bankruptcy's). The notification throttle (`core/notify.js`, round 6 · group 2: what may sound and when) is in "Playtest round 6 · group 2". **Sound on / off** on the start screen and in the pause, `skyHub.sound`, mutes everything within ~30 ms (without a click). The shared output goes through a soft limiter.

## Cheats (keyboard only, Shift + key; only on a page with `?cheats` in the address)

Without `?cheats` (for example `…/sky-hub/?cheats`) Shift+key does nothing: an accidental `Shift+N` will not skip a month and will not mark the game as cheated. The `Cheats.*` functions in the console always work (recipes in `spec/code.md`, the `tools/`). Each shows a banner and marks the game as cheated (no records): `Shift+M` +100 M; `Shift+1…6` this rank at once; `Shift+N` skip a month; `Shift+B` finish everything under construction; `Shift+S` snowfall now; `Shift+K` a strike; `Shift+F` a system breakdown; `Shift+E` the next random event; `Shift+A` all services one level up.

**The frame meter** (not a cheat: it changes nothing in the game): a page opened with `?perf` (`…/sky-hub/?perf`) shows a small box on the left — the frames a second and the screen's refresh, the phone's frame cap, the main loop's JS time a frame, the map's redraws a second and their cost, the pixel ratio and the last autosave's time (`ui/perfmeter.js`). It is for measuring on a real phone; English only, never in the player's texts.

## Saving

- Everything is saved in the browser every 30 seconds (`AUTOSAVE_SECONDS`; it was 5 s until 2026-12-17, see spec/code.md › "The frame loop's cost"), at the pause, at every night, on minimising and on closing: `skyHub.game.v1` (the current game), `skyHub.checkpoints.v1` (the dawns of the last 3 months, the start of each rank), `skyHub.records.v1`, `skyHub.settings.v1`, `skyHub.difficulty`, `skyHub.sound`, `skyHub.lang`. All keys start with `skyHub.`; the game touches nothing else.
- A game opened again shows **Continue** and goes on from the same moment, paused.
- **Cloud save through Google** — per `docs/cloud-save.md`, after the first playable version (decided 2026-12-04).

## Languages, app, graphics

- **Languages:** English (the main one), Russian, Swedish; all texts through `tr()`, the tables `data/lang-ru.js` / `data/lang-sv.js`. The names of countries and cities are translated, the names of airlines, brands and aircraft types are not.
- **App:** installable as a PWA and works offline (`manifest.webmanifest` with the `id` `/ivan/sky-hub/`, icons, `sw.js` from `tools/sw-build.js`, `update.js`).
- **Graphics:** isometric 2:1 on Canvas 2D, all drawings are procedural and cached by scale, as in the other games of the repository. The whole airport is visible zoomed out, and one stand with an aircraft, vehicles and people in vests zoomed in. Aircraft of real types, to scale and in the airlines' liveries. Time of day and seasons: snow, light summer nights in the north, a hot haze in the south, the apron lights at night. **A palette by country:** Scandinavia — pines, birches, red wooden houses; the Mediterranean — white houses with terracotta roofs, olive trees, palms, dry grass; Iceland — black lava, moss, no trees. Each of the 9 terminals is drawn separately (the kind and the size can be told at a glance); construction is visible (slab, walls, crane).
- **Phone and tablet:** landscape first, portrait works with bottom panels; on weak devices the graphics simplify themselves (fewer people, vehicles, shadows) and come back by themselves when it would be light enough. To spare the battery (2026-12-17) a phone draws at most 30 frames a second, 60 while a finger is on the screen, and a game at ⏸ redraws its map only for the hands (and 10 times a second for the weather). On low screens (≤ 640 px) the goals and the offer are one row on the right, the goals one chip; while a tool is picked, they are hidden. The night report on a phone is a full-width sheet with an always visible "Continue" button; tapping the meters or the pace opens the names; every button on a touch screen has a hit area ≥ 40 px. The map under a screen that covers it is not drawn (see spec/code.md).

## Code and files

The project is self-contained (it does not depend on files outside its folder). Code is taken from other games of the repository by **copying**, with the unneeded parts removed: from `city-builder` the isometric grid, the map generator, the sprite cache by scale, the map gestures, the toolbar, the building ghost, drag-drawn lines, the bulldozer, the building card with Upgrade / Repair / Demolish; from other games the aircraft and their liveries, the vehicles, the people, the turnaround, the queues, the teams and systems, the finances, the bot. Layout per `docs/code-layout.md`:

```
sky-hub/
├── SPEC.md, index.html, styles.css, constants.js, game.js
├── data/    countries.js (climate by month, wind rose, demand, seasonality, wages, airlines, brands, palette),
│            sites.js (sites: map size, generator, demand, land price), buildings.js (buildings, prices, ranks),
│            terminals.js (3 kinds × 3 sizes), aircraft.js, airlines.js, brands.js, domains.js (the services' ladder),
│            people.js, service.js (the technical service's levels), ranks.js, asks.js (the owner's asks), events.js, notify.js (how each event may reach the player), lang-ru.js, lang-sv.js, icons.js
├── core/    utils.js, keepscroll.js (setHtml: a redrawn screen keeps its scroll), events.js, notify.js (the notification throttle), storage.js, i18n.js, settings.js, audio.js, input.js, cursor.js, update.js, icons.js
├── sim/     state, mapgen (map from a seed, countries and sites), placement (placement rules, taxiway connectivity),
│            calendar, weather, market (demand, attractiveness, bottlenecks, the terminal's load), lacks (what a refusal lacks: price and reasons), buildinfo (what a building gives now), load (how full each building is at the busiest hour: the Load map mode), advice (the best things to do now), airlines, schedule, flights, runways,
│            stands, reserve (the terminals' apron reserves: stands moved into the gates, the older saves), turnaround, passengers, terminal, tasks, people, systems, service (the technical service), construction, finance, invest,
│            meters, ranks, asks, events, month (the played day and night), pace, actions, cheats
├── render/  palette.js, iso.js, ground.js (terrain, water, mountains, forest, towns), airport.js (runways, taxiways, aprons,
│            buildings), terminals.js (9 terminals), aircraft.js, vehicles.js, traffic.js, sky.js, map.js, interiors.js
├── ui/      text.js, screens.js, newgame.js (country, site, name), hud.js, buildbar.js, tray.js, cards.js,
│            finance.js (🪙 Money), services.js (👷 Services: opscenter.js's list and people.js's department cards), programmes.js (the Grand programmes), people.js, buildinfo.js (the build bar's info panel and the cards' benefit block), opscenter.js, airlines.js, development.js, nightreport.js, checkpoints.js, hints.js, news.js (the event lines), changes.js (the card "What changed in your airport" of an older save), sounds.js, perfmeter.js (the frame meter of `?perf`)
├── tools/   bot.js and policy.js (the bot director: balance), mapgen-check.js (every country × site × 50 seeds:
│            the map is playable, the minimal airport fits), placement-check.js, and from playtest round 4 the checks
│            by area: wind-check.js, flights-check.js, info-check.js, money-check.js, payback-check.js, newbie-check.js, brands-check.js, livery-check.js, render-cache-check.js, menus-check.js, camera-check.js, notify-check.js, shots-notify.js, lacks-check.js, shots-info.js, advice-check.js, shots-bulk.js, offers-check.js, cargo-check.js, asks-check.js, shots-g6.js, failures-check.js, shots-service.js, reveal-check.js, shots-reveal.js, meters-check.js, shots-meters.js, load-check.js, shots-backup.js, shots-tunnel.js, edge-check.js and shots-reserve.js (the apron reserve, the gates, the piers, the buses, an older save), shots-piers.js (piers, jet bridges and the front gallery turned all four ways), perf-check.js (what a frame costs on a phone's viewport) (see "Testing and balance")
├── docs/    balance.md (the bot's report), showcase.gif
├── README.md, README_RU.md, README_SV.md, icons, manifest.webmanifest, sw.js, screenshot.png
```

## Work plan (sessions)

1. **Map and construction:** choice of country and site, the map generator, the grid, the placement rules, the runway, taxiways, apron, stands, road, terminals as buildings, construction in nights, money; isometry with the countries' palettes; saving. Playable: an airport can be built.
2. **Flights and passengers:** the played day and night, the pace, flights, the turnaround, the tray, check-in, security, passports, baggage, 9 terminals at work, charges, shops, the market and the bottlenecks, airlines with offers.
3. **People and automation:** departments, teams, chiefs, unions, systems, breakdowns, drill; Finance, the Ops centre, Departments.
4. **Growth:** ranks, the owner's asks, Development, the night report, events and weather by country, loans, bankruptcy and checkpoints, the bot and the first balance.
5. **Polish:** translations, sound, hints, PWA, icons, README in three languages, the screenshot and showcase, the card in the gallery.

## Decisions (agreed with the user 2026-12-04)

1. **Name:** *Sky Hub*, folder `sky-hub`, keys `skyHub.*`.
2. **The third terminal kind is low-cost** (domestic, international, low-cost; each in small, medium and large).
3. **Countries:** Sweden, Norway, Finland, Iceland, Spain, Greece.
4. **Airlines, shops and cafés are real**, with simplified emblems and logos and a note "not affiliated with the companies" in the README; the people are invented.
5. **Time:** one played day is one month.
6. **End of the game:** rank 6 "World hub" with a festive finale, then endless play.
7. **A terminal** takes the plot of its largest size at once and grows on it: small → medium → large.
8. **Money:** numbers as in kronor, no currency, 🪙 in the HUD, the abbreviations k / M (thousand / million).
9. **Cloud saving** comes after the first playable version.
10. **Free play only**, no scenarios.
11. **Building by tiles, as in City Builder.**
