# City Builder — SPEC

Developer/agent spec for the `city-builder` project. Repo-wide conventions live in the root `SPEC.md` and `AGENTS.md`; this file only describes this game. Keep it in sync with the code.

| Working on… | Read |
|---|---|
| the balance, a rule or a number of the sim, what is fun and what is not | [spec/analysis.md](spec/analysis.md): the game as measured by the bot, ten findings with their figures |
| a session of the plan; a new building or level, the seven titles and the hour, the way out of a mistake | [spec/plan-2.md](spec/plan-2.md): the design that answers the owner's notes 1, tried in the bot; **its § 9 is the table of the sessions** after S1 and U1, § 10 the owner's decisions |
| a session of the second plan: what a newcomer sees, real choices, the last stretch | [spec/plan-3.md](spec/plan-3.md): the design that answers the second look, with what was built; **its table of the sessions** says what comes next. The look itself: [spec/analysis-2.md](spec/analysis-2.md), the finished game played and measured again, with its small faults F5–F19. The last stretch, designed with its numbers: [spec/plan-3-last-stretch.md](spec/plan-3-last-stretch.md) |
| the rules plan 2 takes over (nature and the kinds of map, fires, stars) | [spec/plan-1.md](spec/plan-1.md): the first design with exact rules and start values, and how S1 and U1 were built |
| a session of the super mode | [docs/super-mode-rules.md](docs/super-mode-rules.md) |

## Idea

A small city-building game for kids, in the spirit of SimCity but much simpler. The player lays roads and places houses, shops, factories and parks on a map with a river, lakes, a forest or an open plain. People come to the city for its jobs, its happy residents, its title and its attractions, move into the houses, work in the shops and factories and pay taxes; happy residents make their houses grow from small cottages into apartment blocks and, round a hospital, into towers. The city earns seven titles (Hamlet → Village → Town → City → Big City → Metropolis → Capital): each asks for its residents and, from Town on, for a **project** the player chooses and saves for (a stadium or a university, a zoo, an amusement park or a TV tower …), and opens new buildings and the next levels of those that stand (a shopping mall, a fire station with a helicopter, a university…), bought from a building's card. Besides its taxes a city can live on the goods of its factories (a harbour) or on its sights (hotels), and work in offices round a university. The last title, Capital, takes about an hour and is the end the game works towards; the city can be built on after it, for the five [stars](#stars) that wait from Metropolis on. Fires and floods can hit the city; fire stations and embankments protect it. The city is saved in the browser and can be continued later.

## Screens

- **Start screen:** the language switcher (EN · RU · SV) at the top, the title, **Continue** (only when a saved city exists, with its name, population, date and difficulty under it; the default button then), the difficulty (Easy / Medium / Hard toggles with a line on what the level changes), the **map** (Random / River / Lakes / Forest / Plain, with one line on what to do there; → [The map](#the-map)), **New City** (asks first when a saved city would be replaced, with the map to pick once more), Sound On / Off, a **How to play** toggle and the **records**: a table with a line per kind of map and a column per difficulty; each cell has the best title won there with its icon, its time and the most stars, and a tap on it lists that city's figures below (`data-record`, `#recordName`, `#recordList`; nothing is shown before the first record). On a low screen Continue and New City stand on the left and the choices on the right, so both are seen without scrolling. Behind it the saved city is drawn (or, with none, a fixed preview map of the picked kind, never saved).
- **Game:** the map fills the screen. HUD at the top: money (a button: opens the budget; red and blinking in debt), population with the newcomers a month as things stand ("1 240 **+18**"; a button: opens the People card; orange while they find no home, red at 0), date (month and year), the current title with the figures of the next one and a bar ("Town · 824 / 1 500", or "needs a project" once the residents are there; "Capital · ⭐ 4 of 5" at the end; a button: opens the [Next title card](#titles-and-their-projects)), the speed buttons ⏸ / ▶ / ▶▶ / ▶▶▶, the 😊 happiness overlay toggle and the pause button. A phone held upright puts the money and the speeds in the first line and the rest in the second. Right under the bar, however many lines it takes, the alerts: the fires that no fire station comes to, counted (with **Show me**, which centres the map on one), and the flood, and at most two **⚠ chips**, one per trouble (→ [Troubles and the ways out](#troubles-and-the-ways-out)); a tap on a chip opens the way-out card, and no chip is shown while that card is open. The build toolbar at the bottom: one button per tool (its picture drawn by the renderer, name in up to two lines, price, keyboard key). **Road and Bulldozer are pinned** at its two ends; between them the others in a fixed order in four parts with a thin line between them (`TOOL_PARTS`: what a new city has · what the Village · the Town · the City opens), so what is new stands on the right of what was there and no tool moves when another one opens; what a city can do without (Plant trees, the Embankment, the Beach) stands at the end of its part. What the **next** title opens is greyed out with 🔒 and the title's icon (tapping one says which title that is), but not on a phone held upright, where four tools fit; a tool two titles away is not shown, nor a one-per-city building that stands; prices out of reach turn red. When the tools do not fit, the middle scrolls (a finger, the wheel) and arrows in columns of their own beside it say there is more (a button for a mouse, only a sign on a touch screen), so they cover no tool; a picked tool scrolls into sight, and after a new title the first new one does, once, and the new ones pulse. A tip next to the pointer (or above a ghost waiting for ✔) shows the price, or why it can't be built there. A ghost that would have **no road to the highway** is orange and says "No road here: it will not work" (it can still be built), and a piece of road that leads nowhere carries a 🚧 until it is joined (`loosePieces` of `render/scene.js`); a tap on the sign takes the Road. A factory's tip also says "Smoke would reach {n} houses", a service's "Visitors here: {n} / {m}", a clinic's how many blocks its hospital would let grow into towers and the residents that brings. **Messages** (`Hud.showBanner`) stand in a banner at the bottom as long as their words need (`messageMs`: 1.5 s and 0.35 s a word, 2.6 to 8 s), one after the other, at most three waiting; what answers the player's own tap comes at once; behind a dialog their time stands still; they never lie over ✔ and ✖. What the map or an alert shows by itself gets none (a house that grew, a fire that is out, a building moved, opened or upgraded).
- **Building card** (tap a building with no tool in hand), from the top: the name (a house by its level: Cottage / House / Apartment block / Tower, "Level 2 / 4" beside it; Ruins); **what is wrong with the button that helps** (a house nobody moves into: "Nobody wants to live here: Factory smoke −25. It needs happiness 25." with Build a park / Build a shop / Lower the tax by the strongest minus; no road → Draw a road; damaged → Repair · $…; closed → Open again · $…; in ruins → Rebuild · $…; a factory with homes in its smoke, a service with no house in its reach → Move in orange; [too crowded](#crowded-services) → Upgrade or One more; on fire); the figures (a house: residents, happiness with a bar and its parts, each +/− with its reason, and when it grows: "It grows when it is full and its happiness is …" / needs a school / what an apartment block lacks for a [tower](#towers), with the button that helps / waits for jobs / it will grow soon; others: workers, visitors / room, upkeep); **the next level** as a table Now → After of the figures that change (jobs, reach, happiness, room for visitors, newcomers, upkeep; better green, worse red) with its button Upgrade · $…, and how much money is missing under it; a row of **deeds**, each with its figure under it: **Close** (+$… a month) · **Move** ($…) · **Demolish** (+$… of $…: what comes back out of what was paid; **Undo** in the month it was built, **Clear** · $5 for ruins); 🔒 and the title that opens the next level; what the building is, last (a house: not on a low screen). `nextLevel()` and `UPGRADE_ROWS` of `ui/info.js` are the two places to extend for more levels or figures. On a low screen (a phone in landscape) the parts are in two columns and the buttons stand beside their texts, and the card of a building with a next level is wider, its table on the left and its button on the right, so no card of a building needs scrolling at 360 px of height. The upgrade is not shown on a building that is damaged, closed, cut off or in the wrong place (but on a factory: its next level has less smoke). The building's area of effect is tinted on the map and the building outlined while the card is open. A button of the card takes no focus, so Enter never buys.
- **Budget card** (tap the money, or Budget in the pause dialog): first the tax slider (0–20 %, default 9 %) and what the value under the finger does: the money every month (`moneyAt(tax)` of `sim/city.js`, the month's own formulas), the happiness of every house and the newcomers a month (`cityDraw(tax)`). Under it two buttons, **one percent less** and **one percent more**, each with the money and the newcomers a month it would change (`taxStep` in `sim/economy.js`, the same as `whatIf` finds), and one sentence: "One percent more: more money, fewer newcomers." Over 9 %, when the next title waits for people and not for money (`taxKeepsPeople`), it says "The next title waits for people, not for money. A lower tax brings them.", and how many full homes this tax keeps from growing (`homesHeld`). Then last month's taxes from residents and businesses, upkeep of roads and bridges and of parks and services, what was left over, jobs filled / jobs, unemployment (from the first month on).
- **People card** (`ui/people.js`; tap the population): the one thing to do first — too few homes ("Not enough homes: last month 14 of the newcomers drove on." **Build houses**; when the land is used up, `outOfRoom`: "grow taller with a hospital, or cross the river" with **Build a clinic** / **Show the clinic** · **Build a bridge**), free homes nobody wants or an average happiness under `UNHAPPY_CITY` 60 (**Show the faces** switches the 😊 overlay on; when the crowds are the strongest cause, the fullest service with **Show it**), a tax over 9 % with what the normal one would bring ("Your tax is 14 %. At 9 %: +31 newcomers a month, homes that would grow: 120" and **Lower the tax**, which opens the budget), residents without work (**Build a factory** · **Build a shop**) — or, when nothing is wrong, "Newcomers: +18 a month". Then the parts of the flow with their +/−, the free homes and jobs, and the attractions that may be built now with what they would bring. Its buttons only pick a tool or switch the overlay; nothing in it spends, so no key can. Only one of the building, budget, People, Next title and way-out cards is open at a time. That newcomers find no home, or residents no work, is said by the [stall's line](#a-stall) as long as it lasts.
- **The tint and its strip** (`tintOf` in `sim/nature.js`, drawn by `render/render.js`; `#legend`, `updateLegend` in `game.js`): with a tool in the hand the tiles where it does well are coloured, one meaning for every tool: **cyan** = it does well here (a shore for the harbour and the beach, a university's reach for an office, a very happy place for a house). Only the House tool has more to say, for the lots beside a road: cyan (happiness `TINT_GOOD` 75 or more), pale (`TINT_FAIR` 60: it will grow), yellow (it stays small for now), red (under 25: nobody moves in). One strip over the toolbar says what the colours mean, on a phone as with a mouse; before the first title, when every lot is plain land, yellow reads "a park or a shop near helps" and the tip beside a mouse names which. The tip beside a mouse's house ghost has the figure and the two things that count the most ("Happiness of a house here: 71", "Shop +10, By the water +8"), and "A flood can reach it". A factory's ghost marks every home its smoke would reach with 🏭, and any ghost says how many homes would lose their trees.
- **Way-out card** (`ui/wayout.js`): what is wrong with its figures, what happens if nothing is done, and up to three buttons, the one to try first in orange, each with what it costs and brings. Time stands still while it is open and the card says so; closing it lets the time run on as before. It opens from its chip, and by itself once when a trouble starts (`city.told`), an announced flood each time when a wall can still help: never over another card, a picked tool, a building in the hand, a fire or a flood; money and people troubles are looked at when a month ends, damage when the fire or the water is gone; again after the trouble ended and `TOLD_AGAIN` 12 months passed, or at once when `BIG_DAMAGE` 3 buildings were hit. Its buttons take no focus and Space / Enter do nothing with them, so no key spends. **Moving** a building: its ghost follows the pointer and a click puts it down; with a finger a tap shows the ghost and ✔ puts it down; Esc or ✖ leaves it where it was.
- **First steps** (`ui/steps.js`): a chip on the right under the HUD in every new city with a line on its land and three that tick themselves: a road from the highway (3 tiles), houses along it (4), work (a working shop or factory). A tap on a line picks its tool. It goes when all three are done, at the first title, or by its ✖ (`city.stepsDone`, saved); a saved city that is past them never shows it. After them the same place holds the **goal line** for the next title's project ("Saving for: Zoo $31 000 / $60 000", or "Zoo: the money is there!"), or with none picked yet the reminder to choose one; a tap opens the Next title card. While the city stands still the [stall's line](#a-stall) takes its place. When no title's project is left to save for, it names the nearest [star](#stars) ("Next star: Green city 210 / 400") and opens that side of the card. An open card hides the chip, an alert moves it down; on a phone held upright the goal line stands above the toolbar.
- **The wish** (`ui/wishes.js` → [Wishes](#wishes)): a chip on the right under the goal line (a phone held upright: above it, over the toolbar) with a face, what it says, the figure behind it (it goes down as the player builds) and the reward, 👥 newcomers and 💰 money. A tap leads there: a park, shop, school or fire station → its ghost on the best free lot, waiting for ✔, with the tool in the hand for any other place; a level, a crowd or the smoke → the building's card; the hall → its ghost waiting for ✔; a project of the title that is too dear yet → the Next title card. The one who speaks is marked on the map with the same face, and all who still wait while the tool is in the hand. ✖ folds the chip to a 40 px 💬 button (`wish.shut`), a tap brings it back; the next wish comes unfolded. Met, it says so with a ✔; at the month's end hearts rise from the houses that asked (`Renderer.cheer`, 3 s by the clock, nothing is drawn when there are none) and the chip says thank you for 7 s. It never blinks, takes no focus, and Space / Enter never press it; an open card or dialog hides it.
- **The layout** follows the real height of the HUD and the toolbar (`--hud` and `--bar`, set by an observer in `game.js`; what is open now stands in the body's classes `has-…`, from another one): the alerts (on the left on a low screen), cards, steps, banner and ✔ / ✖ bar stand between them and never cover each other. On a phone held upright they stand one under the other: the alerts under the bar, a message under the alerts, the card at the bottom and never higher than what is left between (`--alerts`, the height of the alerts from the same observer; `body.said` while a message is there; the card scrolls instead, and what was under the finger stays there), so a flood or a festival's words are read with a tall card open (group `places` of `tools/stage-shots.js`). Every tap target is 40 px or more; where the drawing is smaller, an invisible edge makes it so (the end of `styles.css`).
- **Pause dialog:** Continue (default), Budget, New City (asks to confirm), Main Menu (the city is saved first), Sound On / Off.
- **Milestone dialog:** the title's icon, "<name> is now a <title>!", a picture with its name for each new tool (`Toolbar.opens`), one line, and Continue. The line says that fires and floods may come and what helps (at the Town), that there are five stars to win (at the Metropolis, with the five under the title, those the city holds lit), or names up to three buildings that can be given a level now. What the next title asks for, the newcomers and the levels stand on the cards that are there for them; the times and the records on the start screen and in the Capital's panel. Continue keeps playing. It closes any open card, and while it is up no alert, chip or banner shows: one window at a time, also in a month that brings a trouble with the title.
- **The Capital** (`showCapital`): fireworks over the city with a headline for `HEADLINE_MS` 5 s (a tap goes on), then its panel: the city's figures (time, residents, happiness, homes, towers when it has any, what was built), the month of each title, the stars, the record, and **Go on building**. The game goes on after it; the title card then opens on the stars, with the city's titles and their months on its other side.

## The map

- A square grid of `MAP_SIZE` × `MAP_SIZE` tiles (48 × 48), drawn **isometric** (2:1 diamond tiles, `TILE_HW` × `TILE_HH` = 32 × 16 px at zoom 1) with Canvas 2D on a board with earth sides; all graphics procedural (no image files).
- Generated from a random seed for every new city (`sim/mapgen.js`), in one of four kinds (`MAP_KINDS`, `city.mapKind`; Random picks one by the seed). The land decides how a city is built from its first street:

  | Kind | The land | What it asks for |
  |---|---|---|
  | River | a river 2–3 tiles wide from the top edge to the bottom one on the right part of the map (x 26–42), a lake away from the highway, forest patches | a small bank first, then bridges |
  | Lakes | five lakes, the nearest about eight tiles from the highway's field, no river | homes on many shores, and walls against the floods |
  | Forest | about half of the land is forest, a narrow river | cheap happiness between the groves; every tree cut costs $20 |
  | Plain | open grass, one pond far off, a few groves | room for everything, but happiness has to be built and planted |

  Every map of every kind has the open field at the highway's end, a lot for the airport and five of 3×3 and one of 6×2 on its bank, a harbour's lot on a shore a road can reach, and land for the 15 000 of the Capital (the bot's careful city uses 1 300 to 1 750 tiles); `tools/map-check.js` proves it on 200 maps of each. A river map of a seed is the same as in every older version.
- The city starts empty except for the **highway**: `HIGHWAY_LEN` (7) road tiles coming in from the left edge (they can't be bulldozed), drawn fading out beyond the map; the field where it ends is cleared of forest. Land next to water is drawn as sand.
- Camera: pan and zoom (`ZOOM_MIN` 0.22 … `ZOOM_MAX` 2.6, starting at 1.1, 0.8 on a coarse pointer), clamped to the map; it starts centred on the houses (or the highway's end).
- Rendering (`render/render.js`, `render/scene.js`): what stands still is painted once into two pictures, the ground and the objects, and a frame copies them and draws only what moves (→ [Performance](#performance)); buildings and forest tiles are images of their own per look and zoom step (2^¼ apart) by `render/sprites.js`; the objects are drawn back to front, each after everything on the far side of it along u or v (`Scene`'s order, one that holds for any mix of sizes). While a tool is in hand a light grid shows; the ghost of a building is tinted green / red with its area of effect.
- Decorative life: cars drive the connected roads (one per `CAR_PER_RESIDENTS` 25 residents, up to `CARS_MAX` 60), factories smoke (a modern factory lets out only a little white steam), planes take off from an airport every `PLANE_EVERY` 14 s (an international airport every `PLANE_EVERY_BIG` 7 s, bigger planes), fire trucks drive to a fire along the roads and spray it, a fire helicopter waits on its station's roof pad, flies to a fire and pours water on it, burning buildings flame and smoke, water ripples. Icons over buildings: 🚧 no road, 🔧 damaged, 🚒 saved from a fire and being mended, ☹️ a house with room that nobody moves into (`Scene.unwanted`: happiness under `MOVE_IN_HAPPINESS`; it is in the scene's `marked` list, worked out only when `run.rev` changes), and with the 😊 overlay a face per house (green ≥ 70, light green ≥ 50, yellow ≥ `MOVE_IN_HAPPINESS`, red below: the same ☹️).

## Buildings and tools

| Tool | Key | Size | Price | Upkeep / month | Jobs | Unlocked at | What it does |
|---|---|---|---|---|---|---|---|
| Road | R | 1×1 | $10 ($50 over water: a bridge) | $1 ($3 a bridge) | — | start | Connects buildings; drag to draw a line. Every building but a park and a beach must touch a road connected to the highway. |
| House | H | 1×1 | $100 | — | — | start | Home for residents. Grows on its own: level 1 cottage (4 people) → level 2 house (12) → level 3 apartment block (40) → level 4 [tower](#towers) (100). |
| Shop | S | 1×1 | $250 | $10 | 8 | start | Houses within 6 tiles +10 happiness. |
| Factory | F | 2×2 | $400 | — | 30 | start | Houses within 4 tiles −20 (each more factory −5, down to −40). |
| Office | O | 1×1 | $2 000 | $40 | 40 | City | Clean work on one tile; far from every university only half of its desks are filled. |
| Harbour | D | 2×2 on the shore, one | $4 000 | $100 | 50 | Town | Earns $15 a month for each of the factories' goods. A flood does it no harm. |
| Hotel | G | 1×1 | $3 000 | $80 | 15 | City | Earns $8 a month for each of its guests, who come for the city's sights. |
| Park | P | 1×1 | $150 | $15 | — | start | Houses within 4 tiles +15. Needs no road. |
| Beach | W | 1×1 on the shore | $150 | $10 | — | City | Houses within 4 tiles +6, on top of a park; for 150 visitors. Needs no road; a flood does it no harm, but it is no wall either. |
| Plant trees | N | — | $20 a tile | — | — | Town | Young trees on free grass, a line with one drag; in `TREE_GROWS` 12 months they are forest. Free to clear while they are young, all of the price back in the month they were planted. |
| Fire Station | E | 2×2 | $1 000 | $80 | 10 | Town | Covers 8 tiles: fires there are put out by its truck and never burn a building down; it never burns itself; houses in it +5. |
| Embankment | K | 1×1 | $50 | $1 | — | Town | Only on a land tile next to water; a flood does not spread past it. Drag to draw a line. |
| School | C | 2×2 | $1 500 | $100 | 20 | Village | Houses within 8 tiles +10, and they may grow to level 3. |
| Clinic | I | 2×2 | $3 000 | $150 | 15 | Town | Houses within 8 tiles +5. |
| Stadium | M | 3×3 | $5 000 | $300 | 30 | Town | Houses within 10 tiles +15; 3 newcomers a month. |
| Village Hall | T | 2×2, one | $800 | $30 | 5 | Village | 2 newcomers a month. |
| Amusement Park | U | 3×3, one | $80 000 | $800 | 40 | City | A landmark: 6 newcomers a month; houses within 10 tiles +6. |
| Zoo | Z | 3×3, one | $60 000 | $600 | 30 | City | A landmark: houses within 12 tiles +10; 3 newcomers a month. |
| TV Tower | V | 1×1, one | $70 000 | $600 | 10 | City | A landmark: every house of the city +3 (`everyHouse`); 2 newcomers a month. |
| Airport | A | 4×8, one | $60 000 | $1 000 | 150 | City | 8 newcomers a month; houses within 6 tiles −15 (noise). |
| Old Town Square | Q | 1×1, one | $15 000 | $200 | 5 | Big City | Houses within 4 tiles stay below an apartment block; up to 12 newcomers a month, one for 3 of them that are lived in. |
| Central Station | L | 4×2, one | $30 000 | $800 | 40 | Metropolis | Its trains bring people for the free jobs: [newcomers or money](#the-central-station), as its card is set. |
| World Fair | X | 6×2, one | $30 000 | $500, + $400 a hall | 60 | Metropolis | Six halls opened from its card, 5 to 20 newcomers a month each when they open. |
| Bulldozer | B | — | $5 (a forest tile $20) | — | — | start | Removes a building (half its price comes back, all of it in the month it was built), a road (its whole price), ruins or trees; drag to clear a line. |

"One" is **one per city** (`one: true`): `taken(type)` of `sim/build.js` refuses a second, also while the first is closed or in ruins (it can be rebuilt), and its tool leaves the toolbar until it is gone.

### Levels

Every building but the house (it grows by itself) and the embankment has better versions, its levels. The next one is bought from the building's card (**Upgrade · $…**) once the city has the title, one after the other, on the same tiles: the building gets the new numbers below and a new look. Not while it is damaged, burning or closed. A repair then costs half of all that was paid for it, demolishing gives half back, moving costs a fifth, and what burnt down is rebuilt with its levels for half.

The levels live in `data/buildings.js`, a list (`levels`) of each building; each says only what it changes against the one before. `b.up` is a number: how many levels the building was given (0, 1, 2 …). `LEVELS[type][up]` (made by `makeLevels()` of `sim/state.js`) are the whole numbers, `def(b)` those of a building, `nextLevelOf(b)` and `levelOpen(level)` what can be bought next; the look is the type with `up + 1` behind it (`shop3`), the chimney's smoke is the flag `smoke`. **A new level is one more entry of the list**, its texts in the language tables and its look.

| Building | Level | Price | Upkeep / month | Jobs | Room | Unlocked at | What changes |
|---|---|---|---|---|---|---|---|
| Shop | Shopping Mall | $1 200 | $60 | 30 | 400 | Town | Houses within 9 tiles +15. |
| | Department Store | $12 000 | $200 | 80 | 1 200 | Big City | Houses within 12 tiles +18. |
| Factory | Modern Factory | $1 500 | $40 | 60 | — | Town | A filter on the chimney: houses within 3 tiles only −12. |
| | High-Tech Plant | $7 000 | $160 | 130 | — | Big City | No smoke at all: homes may stand next to it. |
| Office | Office Tower | $8 000 | $150 | 120 | — | Big City | |
| | Skyscraper | $30 000 | $450 | 300 | — | Metropolis | 2 newcomers a month (the best one of the city counts). |
| Harbour | Container Port | $40 000 | $300 | 120 | — | Big City | $35 a month for each of the factories' goods. |
| Hotel | Grand Hotel | $25 000 | $250 | 40 | — | Big City | $24 a month for each guest. |
| Park | Big Park | $500 | $40 | — | 250 | Village | A fountain and a playground: houses within 6 tiles +20. |
| | City Garden | $5 000 | $120 | — | 700 | City | Houses within 8 tiles +24. |
| Fire Station | Helicopter Fire Station | $3 000 | $200 | 20 | — | Town | Covers 16 tiles (the +5 too); its helicopter flies straight to the fires there, no road needed; its truck still drives to those within 8. |
| School | University | $4 000 | $400 | 50 | 900 | Town | Houses within 12 tiles +15, and they may grow to level 3; 6 newcomers a month. |
| Clinic | Hospital | $20 000 | $450 | 60 | 4 000 | City | Houses within 12 tiles +8, and the apartment blocks among them may grow into [towers](#towers). |
| Stadium | Arena | $20 000 | $600 | 60 | 4 000 | City | Houses within 14 tiles +22; 6 newcomers a month instead of 3. |
| Airport | International Airport | $250 000 | $2 000 | 300 | — | Metropolis | 16 newcomers a month instead of 8; the same noise. |
| Village Hall | Town Hall | $3 500 | $100 | 15 | — | Town | 4 newcomers a month. |
| | City Hall | $150 000 | $1 000 | 40 | — | Metropolis | 7 newcomers a month; the Capital asks for it. |

### Crowded services

A shop, a park, a school, a clinic and a stadium have room for so many visitors (`serves`): 100, 100, 300, 600 and 1 500 as they are built, the "Room" above with a level. The residents of a house are shared among the working services **of a kind** that reach it, by their room (a City Garden takes seven times a park's share). A service with more visitors than room gives its houses `room / visitors` of its happiness, at least 1 point; its reach, its jobs and what a school allows stay (`shareVisitors`, `crowdOf(b)` of `sim/city.js`). **From the Town on** (`CROWD_MILESTONE`, `crowdsOn`): in a village there is room for everybody and nothing speaks of visitors. Where it shows:

- **On the map:** an orange 👥 over a service that gives `CROWD_SIGN` 70 % of its happiness or less and so keeps `CROWD_SIGN_HOMES` 4 homes from growing or unhappy; of several of a kind near each other only the fullest, and never more than `CROWD_SIGNS` 6 at once (`crowdSigns`): one put right makes room for the next.
- **On its card:** "Visitors 828 / 100: too crowded. The houses get +1 instead of +10." with **Upgrade · $…** and **One more · $…**; the table says what the houses get now and after with as many people round it (`crowdAt`). With room for all: a line "Visitors 60 / 100".
- **On a house's card:** 👥 behind the part that comes from a full service, and "Too crowded: Park · **Show it**" while that keeps the house from growing; Show it opens the service's card.
- **On the People card:** the lead when the crowd is the strongest cause of an unhappy city; else a line with **Show it** from `CROWD_TELL` 4 points of average happiness on. **On the way-out card** of "People are leaving" and "Empty homes": the next level of the service that costs the people the most, and one more of it.
- **Before it is built:** a service in the hand says "Visitors here: 60 / 100".

### What the city lives on

Taxes carry every city; what comes on top makes it a city of factories, of offices or of sights. `sim/economy.js` (no DOM) has the rules, `data/buildings.js` the figures of each building, `constants.js` the others. `earnings()` is part of `moneyAt(tax)`, so the month, the budget, the way-out card, the ghosts and the bot have one formula.

- **The harbour** sells what the working factories make: a factory 1 (`goods`), a Modern Factory 2, a High-Tech Plant 3, each for the harbour's `trade` ($15, a Container Port $35) a month. It stands on the shore: one of its tiles at least touches water (`onShore`), where every flood comes; so a flood does it no harm (`dry`; its card says so): a repair every other spring for a building that can stand nowhere else would be no choice. It stops no flood either.
- **Hotels** live on guests. The city has `GUESTS_PER_SIGHT` 25 for every sight: the forest while it has `FOREST_SIGHT` 120 grown trees or more, and one of each kind that works of a Beach, a Stadium, an Amusement Park, a Zoo, a TV Tower, an Airport, an Old Town Square, a World Fair and a City Hall (`sight`). The hotels share them alike, never more than `HOTEL_ROOMS` 50 in one and never as if there were fewer than `HOTELS_SHARE` 2 hotels: the second takes nothing from the first, one too many takes from all. With all of them the fourth hotel is the last that fills.
- **An office** has all its desks only in reach of a working university (`wantsUni`, `teaches`; `uniMap`, filled with the effect maps, so it follows the same dirty flags); elsewhere `DESKS_ALONE` half of them. The jobs of a city are `jobsOf(b)`, never `def(b).jobs`.

Where the player sees it:

- **The budget card:** the rows Harbour, Hotels, Trains and Inventors' Show under the taxes, when they are not nothing.
- **The ghost:** a harbour and the first hotel say "It would earn $465 a month", the next one "One more hotel: $200 more a month from all hotels", in orange and with the upkeep when it brings no more than that; an office "Desks 40 / 40: a university is near" or "Desks 20 / 40: no university nearby".
- **The map** while the tool is in the hand (`goodTiles`): the lots on the shore where a harbour fits, or the free tiles in a university's reach, are tinted. With no lot left on the shore the harbour's tool says "no place" instead of its price, and a tap on it why: nobody saves for a thing he cannot place.
- **The cards:** what a harbour or a hotel earns, now and with the next level; Goods of the factories, Rooms taken 37 / 50, Sights of the city; a factory's table says what the harbour pays for its goods; **Close** shows what closing really brings, which can be a loss. What is wrong comes with its button: an office with empty desks (**Show it: School**, the one that can become its university, or **Build a school**), a harbour without a factory (**Build a factory**), a hotel whose guests do not pay for it.
- **The way-out card:** closing and selling count what a building earns (`savedBy`), so a harbour that carries the city is never offered; closed, it is the first thing to open again; with people out of work and offices half empty, the school to upgrade.

### The land

What the map gives a house for nothing (`sim/nature.js`, `lotEffects`); building in the wrong place takes it away again.

- **By the water** +`NATURE_WATER` 8 with water within `NATURE_WATER_REACH` 3 tiles: the first row on the shore, where a flood comes, and a little behind a wall.
- **Trees nearby** +`NATURE_TREES` 6 with `NATURE_TREES_MIN` 4 grown forest tiles in the 5×5 tiles round the house. A ghost on forest says how many homes would lose them.
- **Planted trees** count as forest after a year, for a home and for the hotels' sight. A grove costs $80 and four tiles of land, for +6 to the houses round it; a park costs one tile, $150 and $15 a month for +15. Nothing is paid for a tree cut, so planting and cutting is no loop.
- The two are a help in the choice of a place, not a second park: with less than about +14 a street still needs its shop and its school to grow, and big homes a park as well.

### Building, pulling down, moving

- Building on forest clears it for `FOREST_CLEAR_PRICE` ($20) a tile, added to the price. Nothing can be built on water, on a road, on another building, outside the map or on a flooded tile.
- A line (drag) goes from the first tile along the longer side, then the shorter one (an L); tiles that can't change are skipped; it is built as far as the money goes. The price of the whole line shows while dragging.
- Demolishing a building in good order gives half its price back (`DEMOLISH_REFUND`), a road or a bridge its whole price (`ROAD_REFUND`; not what the trees cost), also in debt. **Undo:** a building still whole in the month it was built (`b.builtAt`) gives its whole price back with the trees cut for it (`b.cut`); not a station whose crew has been out, nor what was rebuilt from ruins. Ruins and a damaged or burning building cost `BULLDOZE_PRICE` $5 to clear (`demolishCost`). Repairing costs half the price (`REPAIR_SHARE`).
- **Close** (`closeBuilding`): a building with upkeep costs nothing and gives nothing (no jobs, effect, cover or newcomers), with a sign and pale on the map. Opening it costs `REOPEN_MONTHS` 3 months of its upkeep; a fire station's crew is back `CREW_MONTHS` 2 months after that. Both are there so that closing at the month's end, or opening a station when it burns, never pays.
- **Move** (`moveBuilding`): for `MOVE_SHARE` a fifth of what the building and its level cost (free in the month it was built) plus the trees of the new place, with its level. Not a house, ruins, a damaged or burning building, a station whose crew is out, nor out of a flood's reach while the water is there.
- **Rebuild** (`rebuild`): ruins become what they were for `REBUILD_SHARE` half the price, a house one level lower.
- Upkeep is × the difficulty's `upkeepMul`. Prices, sizes and effects live in `data/buildings.js`, every other number in `constants.js`.

## Rules

- **Time:** one in-game month lasts `MONTH_SECONDS` (10 s) at ▶; ▶▶ is ×2, ▶▶▶ ×4, ⏸ stops it. Building is allowed while time is stopped. The month and everything in it (fires, trucks, floods, cars) run on game time.
- **Connection:** the road tiles connected to the highway's first tile are found by a flood fill whenever a road or a building changes; a building works only if one of them touches its side. A park needs none (`needsRoad`: only what people live or work in, or what covers others, does).
- **Jobs:** `WORKER_SHARE` (35 %) of the residents work. They fill the jobs of the working buildings (connected, not closed, not damaged, not burning, not ruins); unemployment = workers without a job / workers.
- **Happiness** (0–100 per house, `houseHappiness`): `HAPPY_BASE` 50 + the effects of the buildings around it (one of each kind counts, the one that gives the most; factories add `HAPPY_EXTRA_FACTORY` per extra one) + 5 in a fire station's cover + 3 with a TV tower in the city + [the land](#the-land) (by the water 8, trees nearby 6) − unemployment × `HAPPY_UNEMPLOYMENT` (30) ± `HAPPY_TAX` (6) per tax % away from 9 % − 10 for a house of level 2, − 20 for one of level 3 and − 30 for a tower (`HOUSE_EXPECTS`, "Big home wants more") − 100 when damaged. A shop, park, school, clinic or stadium gives less when it is [crowded](#crowded-services). Recomputed when something is built or removed, the tax changes, and every month.
- **Newcomers** (`cityDraw` in `sim/city.js`): the people who want to move in are one flow for the whole city, never below 0, worked out whenever the city changes (`stats.draw`):

  | Part | People a month | Constants |
  |---|---|---|
  | The highway | 2, on Easy 4, on Hard 1 | `DRAW_BASE`, the level's `draw` |
  | Free jobs / not enough jobs | (jobs − workers) / 5, from −6 to +6 | `DRAW_JOBS_PER`, `DRAW_JOBS_MAX` |
  | Happy / unhappy residents | (average happiness − 50) / 5; every resident counts once, an empty city as 60 | `DRAW_HAPPY_PER`, `DRAW_HAPPY_EMPTY` |
  | The title | Village 2, Town 4, City 7, Big City 9, Metropolis 12, Capital 15 | `DRAW_FAME` |
  | Attractions | a stadium 3 (arena 6), a university 6, an airport 8 (international 16), the hall 2 / 4 / 7, an amusement park 6, a zoo 3, a TV tower 2, a skyscraper 2: the strongest working one of each kind | `draw` in `data/buildings.js` |
  | Good news travels | 4 for each [wish](#wishes) granted in the last 12 months, three at most | `WISH_DRAW`, `WISH_NEWS`, `WISH_NEWS_MAX` |
  | The World Fair | the sum of its open halls, each at most `HALL_MOST` 20 | `FAIR_HALLS` in `data/buildings.js` |
  | The Old Town Square | one for `SQUARE_PER` 3 small houses round it, at most `SQUARE_MOST` 12 | |
  | The Central Station | one for `TRAIN_JOBS_PER` 80 free jobs, at most `TRAIN_PEOPLE_MOST` 35, while its people move in | `trainDraw` |
  | A festival | 8 / 16 / 25 (the Games 8, the Inventors' Show none) while a [festival](#festivals) goes on | `draw` in `data/festivals.js` |

  `cityDraw(tax)` and `averageHappiness(tax)` give the same for another tax rate; they change nothing. Every month the newcomers fill the free places of the homes that are on the road, whole and at `MOVE_IN_HAPPINESS` (25) or more, the happiest first (of two alike the older one). Who finds none drives on (`stats.turnedAway`). So homes built ahead of the flow stay empty, and with no work the first street stops at a few residents: the People card and a banner say so.
- **Leaving:** below `LEAVE_HAPPINESS` (20) a fifth of a house's residents leave every month. The residents of a house that has no road, is damaged or in ruins **wait** for it (`b.away`) for `RETURN_MONTHS` 6 months and come home in the month after it is whole again, before any newcomer. Those who don't fit into a rebuilt house, one level lower, wait on until it has grown back, and it grows back sooner (`rebuild`: 2 or 3 months are missing, not all); after the 6 months they are gone.
- **The highway never stops:** the newcomers are never fewer than the highway's own share (4 / 2 / 1 by the difficulty), whatever the parts take away (`stats.thin`).
- **House growth:** a full house grows to level 2 after 3 months in a row at a happiness of 60, to level 3 after 6 months at 75 with a working school in reach (`GROW_AT`, `GROW_AFTER`), to a tower as below, while unemployment is ≤ 10 %. A house below `SHRINK_HAPPINESS` (25) for 3 months goes down a level.
- **Money:** every month taxes come in — residents × tax % × `TAX_PER_RESIDENT` ($20) and employed × tax % × `TAX_PER_WORKER` ($20), × the difficulty's `taxMul` (of every percent over `TAX_DEFAULT` 9 % the first `TAX_ALL_PAY` 1 500 residents pay all, those above that number `TAX_OVER_SHARE`, half: `paidTax`; so a high tax helps a small town in need and is no gold mine for a big city, and the budget card says so) — what the harbour, the hotels, the station's trains and an Inventors' Show earn is added ([What the city lives on](#what-the-city-lives-on)), and the upkeep of roads, bridges and buildings (not ruins, not closed ones) goes out.
- **Debt and the region's help** (`regionHelps`): money may drop below zero, and no city ends. After `debtMonths` months in debt in a row whose month still lost money (Easy 6, Medium 4, Hard 3; one fewer after each rescue, never under `DEBT_MONTHS_MIN` 2) the region pays the debt, leaves the level's `grant` (half as much each further time, but a city with nobody left in it at least `RESCUE_EMPTY` $600: a shop and three homes), closes the buildings with the highest upkeep until the month is not negative (never a home, a road or a wall), and fewer newcomers come for some months. A city in debt whose month is positive is paying back and is left alone. `city.rescues` counts the rescues; the city's records are marked with them.

### Towers

`sim/towers.js`. An apartment block (level 3) that is full and at a happiness of 85 for 9 months in a row is **ready**, and where a **working hospital** reaches it, it grows into a tower of 100 residents. So the hospital's place is the city's centre.

- **One at a time:** every `TOWER_MONTHS` 4 months each hospital lets one ready block grow, the nearest to it first (`raiseTowers`), so a centre grows up from its middle outwards, never by thousands of empty places at once, and a second hospital is worth its price. A burnt tower comes back beside this line, while its residents still wait.
- **A tower stays one** when its hospital is closed, moved, burnt or sold; only no new ones grow. A burnt tower is rebuilt as an apartment block, a sad one shrinks as every house does.
- **Before it is built:** a clinic in the hand (or moved) says "A hospital here: 14 apartment blocks may become towers, +840 residents" (`towersAt`; blocks another hospital reaches do not count), and both reaches are drawn, the hospital's in yellow. The clinic's card has the same figure in its table as "Room in towers", the hospital's card the towers round it and the blocks that may still grow.
- **An apartment block's card** says the first thing it lacks: a clinic nearby (**Build a clinic**), its hospital (**Show it**; 🔒 until the City), a hospital that works again (**Show it**), happiness (the button for what would help its people most: a lower tax, a park, a shop, the next level of one nearby), or only its turn ("Before this one: 3").
- **Tall or wide:** the first bank holds about 8 700 residents in three levels. The Capital's 15 000 need towers there or bridges and a second town. A tall city makes about a third fewer builds and needs better services (−30 for a tower), a wide one is there 5 to 10 % sooner. When people find no home and no more than `LAND_FULL` 35 % of the land reached is free (what is left are strips and corners), the People card names both ways; the bridge only with `LAND_OVER` 150 tiles over the water.

### Troubles and the ways out

`sim/wayout.js`, no DOM. `troubles()` lists what is wrong, the most pressing first; `wayOut(trouble)` gives up to three ways out with their figures without changing the city; `takeWay(way)` does one. The figures come from the month's own formulas asked about a change that is made and taken back at once (`whatIf`), so a button promises what the next month brings: `tools/wayout-check.js` compares the two. What the money does not cover comes last and says how much is missing; the strongest cause of people leaving is always among the three, also when the money does not reach for it yet.

| Trouble | When | The ways, in this order |
|---|---|---|
| `debt` | money below zero. While the month is positive only its chip, with the months until it is paid back; when that takes more than `SLOW_MONTHS` 12, the card opens too | as `loss`; when it earns, but slowly: what to sell that pays the debt at once |
| `loss` | the month is negative, the people on their way do not turn it, and the money lasts under `LOSS_MONTHS` 12 months | open a closed harbour or hotel again when it earns more than it costs; close what hurts the fewest houses; the lowest tax that turns the month (not one that sends the people away or that newcomers do not move in under); each leaves at least a dollar a month, because a town at exactly 0 with nothing in hand shows no trouble and never moves again; sell what nobody uses, or the dearest building. In a town nobody lives in, the tax back first |
| `rising` | a flood is announced and would reach a building | a wall across the part of the shore it would come over (its price, and how many it keeps dry); as much of it as the money allows; by hand |
| `burned` | ruins | with no money for a single home: rebuild on credit; rebuild all; the homes only; a fire station where it covers the most of them (its ghost waits for ✔) |
| `damaged` | after a fire or a flood | with no money for a single home: repair on credit; repair all, or as many as the money allows; a wall on this shore |
| `leaving` | `LEAVING_SHARE` 4 % fewer residents than `LEAVING_MONTHS` 3 months ago, or homes cut off from the road | the largest causes: a road, the tax back to 9 %, open the workplaces again, a university for half-empty offices, work, the factory's smoke, a park, a shop |
| `empty` | `EMPTY_HOMES` 10 empty homes, or 4 that are half of all, for `EMPTY_MONTHS` 6 months | the two largest causes; sell the empty homes a year of newcomers will not fill, with the roads that lead only to them |
| `helped` | after a rescue | open again what the month can carry |

**A poor town gets out too** (session R2, `tools/recover-check.js`):

- **People who wait for their home come first.** `burned` or `damaged` is the first trouble, before debt and loss, as soon as one of their homes can be put right: they pay the taxes that end the other troubles, and they wait only `RETURN_MONTHS`. Damage nobody waits for comes last. What the money covers is chosen by `workOrder` (`sim/build.js`): the homes with the most people waiting, with them the work these people had, then the rest; what is too dear is left out, not all that comes after it.
- **Those who wait are counted** when the card asks what the city can do without (`lossOf`, `spareJobs`): the park and the factory of a flooded quarter are not "unused".
- **On credit** (`creditWay`, `workOnCredit`): a town that cannot pay for one home its people wait for has them and their work put right now, and the money goes below zero. Only as much as the taxes of those who come home pay back within `CREDIT_MONTHS` 24 months. It is a loan to the dollar, no gift; who can pay for one home is lent nothing. The row says the debt, the people who come home, what they bring a month and the months until it is paid.
- **Money at once** (`cashWay`): when none of a card's ways can be paid and saving would take longer than `SLOW_MONTHS` (one month while people wait), a row sells what the city misses least and what brings enough: roads nobody needs, a closed building, one nobody uses.

### A stall

`sim/stall.js`, no DOM. Nothing is wrong, but the city does not grow because one thing is missing that the player can build now. `stallNow()` finds the first of: newcomers find no home (`homes`: the House tool), and no free lot has a road (`lots`: the Road, or the People card when the land is used up), or the free homes please nobody (`sad`: the People card); more residents without work than houses grow with (`work`: a factory, or a shop when the money is short; `lots` again when no lot by a road is free for it); homes with free places for more than `STALL_EMPTY` 24 months of newcomers and too little free work to bring more (`empty`: "Your homes stand empty: build work, not homes"). A month's end counts it (`stallMonth`); from `STALL_MONTHS` 2 in a row on the goal line's place says it in one quiet line, a tap gives the tool, and it goes when the stall ends. It is never one line more: it stands in for the goal, and beside a project that is paid for, or that the residents collect for, the wish waits. What is really wrong is the ⚠ chips' business.

### Titles and their projects

`data/milestones.js` has the titles, `sim/titles.js` (no DOM) the rules. A title comes at the end of a month in which the city has its residents and its project stands **and works** (on the road, not damaged, closed or burnt); at most one a month.

| Title | Residents | Project | What each choice does that the others do not |
|---|---|---|---|
| Village | 50 | — | |
| Town | 300 | a School | |
| City | 1 500 | a Stadium **or** a University | the Stadium makes a wide area happier and opens the Concert; the University takes no new land, brings more newcomers, fills the offices' desks and opens the Inventors' Show |
| Big City | 4 500 | an Amusement Park, a Zoo **or** a TV Tower | the most newcomers; the happiest houses; every house a little and only one tile |
| Metropolis | 9 500 | an Airport **or** an Arena | the most newcomers and more guests for the hotels, but loud and 4 × 8; the Arena takes no new land, makes no noise and opens the Games |
| Capital | 15 000 | the City Hall **and** a World Fair with three halls | [which halls](#the-world-fair-and-the-old-town-square), and in which order |

**One is enough** for the title, and the card says so: "One is enough for the title. Each opens something of its own." Most cities build both sooner or later. The University draws 6 newcomers and not 3 since session G3: with 3 a city that never built one was as fast as a city with both.

Every title but the last has a project that needs no big lot, and for the World Fair a place is found (below), so a full map stops nobody. A title once won is kept.

- **The residents' money box** (`city.box`; `sim/titles.js`): when the residents of the next title are there, its project is not and the money for it is missing, every resident puts `BOX_EACH` $0.50 into it at the month's end (`boxMonth`). So a city that spends everything goes on too, only slower than one that saves. It pays only for a project of that title, never a debt; together with the city's own money it never grows over what is missing (`boxMost`: of a choice the cheapest, of a list all of it), and it is empty when the title is won. What it paid of a building is kept in `b.boxed` until then: an undo or a sale gives that part back to the box, not to the city. The first time for each title a message says so; after it the goal line does ("🐷 The residents collect: World Fair  $8 000 / $30 000") and the card shows the sum. A project's price in the toolbar is red only when both together do not pay it.
- **The place where the fewest people live** (`clearingFor`, `clearCheck`, `placeCleared`): with no free lot of its size left the card says how many homes would have to go, and a tap shows the lot: its ghost, a 🚜 over each of them, and the button **Pull down and build** instead of ✔. Never a tower, a road or anything big; only homes, small parks and shops. Nothing goes without that button, and **Undo** in the same month puts them all back with their people (`b.gone`).

### The World Fair and the Old Town Square

`sim/fair.js` (no DOM), the card in `ui/fair.js`, the pictures in `render/sprites-fair.js`.

- **Six halls, one price.** The grounds bring nobody. Each hall shows one thing the city has and brings one newcomer a month for so much of it; it can be opened when that is `HALL_LEAST` 5 or more, `HALL_MOST` 20 is the most, and the number follows the city afterwards. The first hall costs $30 000, whichever it is, then $50 000, $70 000, $100 000, $140 000 and $190 000 (`FAIR_PRICES`): the order is the choice.

  | Hall | One newcomer for | What makes it strong |
  |---|---|---|
  | Machine Hall | 6 goods | factories, high-tech plants |
  | Hall of Ideas | 120 desks | offices near universities |
  | World Hall | 15 guests | hotels and sights |
  | Tower Hall | 4 residential towers | hospitals |
  | Sea Hall | 120 residents over the water | bridges; not on a land with one bank |
  | Garden Hall | half a City Garden | parks |

- **Its card** has six buttons, each with the picture, today's number and what it comes from ("Goods of the factories: 128"). The best one is marked, none is picked. A tap picks one and gives the button that opens it; no key opens a hall. The last hall can be undone until the month ends. `b.halls` has the open ones in their order, `b.up` is their number, `b.fresh` those of this month.
- Closed or burnt it brings nobody and does not count for the title. A sale gives half of the grounds and the halls back (this month's halls whole), moving it costs its fifth, a ruin is built up again with its halls for half their price.
- **The Old Town Square** holds the houses within `SQUARE_REACH` 4 tiles below an apartment block (`lowMap`, `heldLow`) while it works; what is a block already stays one, and a burnt one grows back. The ghost marks the houses with 🏡 and says both numbers; the card of such a house says why it stays small and shows the square. Closed or sold, they grow again.
- **The bot** (medium, five seeds): the Capital comes in month 247; with the weakest halls first in month 250, with no square in month 255, with neither and only three halls in month 259 (all before session G3, with which the Capital comes in month 237). A city that spends all its money (`greedy`) is a Town in month 41 with the money box, in month 181 without it.

### The Central Station

One a city, from the Metropolis on, 4 × 2 tiles. Its trains bring people for the jobs that nobody of the city has taken (`freeJobs`), and the player says who comes (`city.trains`, `sim/economy.js`; no DOM):

| Train | Brings | At most |
|---|---|---|
| **They move in** (the green steam train; from the start) | one newcomer a month for `TRAIN_JOBS_PER` 80 free jobs | `TRAIN_PEOPLE_MOST` 35 |
| **They come for the day** (the blue one) | `TRAIN_PAYS` $3 a month for every free job | `TRAIN_JOBS_MOST` 3 000 jobs, $9 000 |

- **The card** (`ui/trains.js`, a part of the building's card) has two buttons with the picture of the train and what it brings **today**; the one in use is pressed and has a ✔. A tap turns the trains at once, for nothing and as often as the player likes; the train on the map changes with it. No key turns them. Under them the free jobs, and what the figures do not say: nobody has a reason to come (build work), the newcomers find no home (build houses), the trains are full.
- **It brings nothing** while it is closed, burnt, damaged or without a road. The choice stays, also when the station is sold and built again. `savedBy` (what closing something saves) counts what its trains earn, also through the jobs of another building.
- **Which one?** People are worth more where the next title waits for residents, the money where jobs are many and homes are missing. The bot sees little difference (medium, five seeds: the Capital in month 237 when they move in, 240 for the day, 241 without a station).

### What can be upgraded now

A button on the Next title card from the City on, when there is any level the city may buy (`anyUpgrade`). `sim/upgrades.js` (no DOM) makes the list, `ui/upgrades.js` the card.

- **One row for each kind and level**, for the building of it that needs it most: the fullest service, the factory with the most homes in its smoke. The row has its name, its price and what the month would bring: newcomers, money, jobs, homes happier, blocks that may become towers; only what is not 0. A tap shows that building with its upgrade button; nothing in the list spends.
- **The figures** are those of `whatIf()`: the level is given, the city counted as the month counts it, and the level taken back. `tools/station-check.js` buys every row and compares.
- **The order** is the months until a level has paid for itself, a newcomer a month counted as `WORTH_NEWCOMER` $400 and a block that may become a tower as `WORTH_TOWER` $8. What brings nothing is left out. What the city cannot pay yet stands in its place with the months to save. At most eight rows, six on a low screen. The World Fair is not in it: it has a card of its own.
- **Never in a frame:** one row costs a count of the whole city, so the list is made when the card opens and when a month ends, one row at a time with the screen drawn in between.

### The Next title card

- **The Next title card** (`ui/title.js`; tap the title in the HUD, or the goal line): the residents with a bar, one button per project, and what the title opens. A project's button has its picture, its price, the one line of what it alone does (`choice` in `data/buildings.js`; the figures are the data's) and how it stands: built ✓; built but not working, and why; "No free lot 3 × 3: move or sell something" (`hasLot`), said before the money is saved; ready to build; or the money saved and in how many months it will be enough at today's balance (`projectState`), or that it never will be. It never scrolls at 740 × 360.
- **A tap on a project** that can be paid takes its tool with the ghost on the best free lot (`bestLot`), or opens the card of the building it grows from; nothing is bought without the player's ✔. On one that cannot be paid yet it becomes the goal (`setGoal`, `city.goal`), which the goal line under the HUD follows.
- **An older city** (five titles, Metropolis the last at 3 000 residents) keeps its title by name and everything it has; what its title opens today is open. Its next title asks for today's residents and project (`Storage.loadCity`: no `titledAt` marks such a save).

### Stars

`sim/stars.js` (no DOM). From Metropolis on (`starsOpen`) a city can win five stars, so there is something to work for after the last project and in a second city. Each asks for another kind of city; none is needed for a title.

| Star | Held while | Easy | Medium | Hard | What it pulls against |
|---|---|---|---|---|---|
| 🏁 Fast city | the Metropolis came within … months | 190 | 225 | 285 | everything that makes a city slower |
| 😊 Happy city | the average happiness is `STAR_HAPPY` 85 or more | | | | money: a lower tax, services with room for all |
| 🌳 Green city | `STAR_TREES` 400 grown trees stand (`forestTiles`) | | | | land for homes and work |
| 🛡️ Safe city | nothing burnt down or was flooded for `STAR_SAFE_MONTHS` 60 months (`lossHappened`, `city.safeFrom`) | | | | the money for stations and walls; what the firefighters save and mend is no loss |
| 💰 Rich city | the month leaves … $ or more at a tax of `STAR_RICH_TAX` 9 % or less | 35 000 | 24 000 | 13 000 | trees and quiet: factories, a harbour, hotels, offices |

- **On Hard** a city the region has helped wins neither Fast nor Rich (its row says so); on the other levels help costs no star.
- **A star can go and come back**, all but Fast. The end of the month looks (`starMonth`). A new one is told by a banner and the sound of a granted wish; a lost one by one quiet line with no sound, at most once in `STAR_TOLD_AGAIN` 12 months for each star, and its return only when the loss was told. It never becomes a trouble and costs nothing.
- **Where they are:** the other side of the Next title card (`ui/title.js`, its button **⭐ 2 of 5**, back with **Title**): a row per star with its figure and what it needs ("Buildings in danger: 3.", "Young trees that still grow: 40."). A tap on a row begins the work: trees in the hand, the budget for Rich, the People card for Happy, a station or a wall for Safe. Then the goal line, the title in the HUD, the dialog of the Metropolis, the Capital's end and the records, which keep the most stars one city held at once.
- **How hard** (the bot, medium, five seeds): `careful`, who does not work for them, holds 1 or 2 at the Capital and at most 2 or 3 at once; the profile `stars` has all five in month 269, 14 % after `careful`'s Capital, in all five cities (easy 255; hard 303, in three of five). No other profile gets all five.

### Wishes

`sim/wishes.js`, no DOM. Between two big purchases a family asks for one small thing. One at a time (`city.wishes.now`), from Village on, never in a trouble, a fire or a flood. The first comes `WISH_FIRST` 4 months after the first title, the next `WISH_EVERY` 8 months after the last one ended, or 4 earlier (`WISH_SOON`) when nothing was built for `WISH_QUIET` 2 months: that is when the player has time. The kinds take turns.

| Kind | Asked when | Granted when |
|---|---|---|
| `park`, `shop`, `school`, `clinic`, `fire` | 6 houses that one more of it would reach have **never** had one in reach (school: from level 2; fire: 12 buildings, from Town on) | at most 1 of those who asked still lacks it (fire: 2) |
| `nicer` | a park or a shop with 6 houses round it can have its next level | it has it |
| `full` | a service has more visitors than places, but not yet so many that a 👥 sign or the People card says so | its next level, or one more nearby takes the crowd away |
| `big` | the hall and its clock tower; one of the next title's projects while the player has not chosen | it stands and works (or another project of that title) |
| `festival` | the hall works, a street fair could begin today and the city has never had a festival: once in a city | a festival is held |
| `smoke` | 4 houses in the smoke of one factory, and there is a place where it would reach nobody | at most 1 of them is left in smoke |

- **Only what can be done.** The tool is open, there is a lot by a road, the money is there or will be in `WISH_SAVE` 3 months. A wish is small: at most `WISH_SMALL` 2 months of the balance (the hall `WISH_HALL` 4), with an upkeep of at most `WISH_CARRY` 40 % of it.
- **The thanks** come when the month ends: `WISH_DRAW` 4 newcomers a month for a year and a fifth of the price of what was asked for (`WISH_PAY`, $1 000 at most; for a crowd the price of one more of its kind). A wish left alone goes away after `WISH_MONTHS` 12 months and costs nothing.
- **It cannot be farmed** (`tools/wishes-check.js` plays the loops): a building keeps in `had` what has ever reached it, so what is sold, closed or moved is never missed in a wish; a level is thanked for once per building (`b.asked`), something big once per city (`gone`); at least half of those who asked must still stand; what is undone in its month grants nothing; and a sale loses half of a price, the thanks bring a fifth.
- **One more kind** is one entry of `WISHES` with its texts in the two language tables; a service that houses need in reach is the entry `clinic` over again, with its bit in `rememberServed`.

### Festivals

`sim/festival.js` (no DOM), the table in `data/festivals.js`. Money turned into newcomers, into more money or into happiness, for a while: held from the hall's card.

| Festival | Held at | A month of it | Price |
|---|---|---|---|
| Street Fair 🎪 | the hall | 8 newcomers | $1.5 a resident, $1 000 at least |
| Inventors' Show 💡 | a University | **$0.60 for every resident** (`pays`) | $0.5 a resident, $500 at least |
| Concert 🎵 | a Stadium | 16 newcomers | $3 a resident, $4 000 at least |
| The Games 🏅 | an Arena | **every home 12 points happier** (`happy`), and 8 newcomers | $2 a resident, $10 000 at least |
| City Day 🎆 | the Amusement Park, the Zoo or the TV Tower, in turn | 25 newcomers | $4 a resident, $15 000 at least |

- **The choice.** One at a time, for `FEST_MONTHS` 4 months, then the city rests for `FEST_REST` 4, whichever it was. So a fair today is a concert that cannot be held for eight months, and either is money the next title's project waits for. What does the city need now: people, money or happiness? A dearer festival for people brings more of them for the same rest and a little less for each dollar. What the player has built decides what he can hold. The price has two figures and follows the residents (`festivalPrice`).
- **Why not** (`festivalStop`): no hall that works, one goes on, the rest, a flood, no place that works, no money. The card says it in this order.
- **No endless button** (`tools/festival-check.js` plays the loops): the rest is counted from the day the festival would have ended, whatever happens to the hall or the place; nothing is paid back; a place that is closed, burnt or damaged brings nobody while it lasts, one that is sold or undone ends it. What the newcomers pay in taxes before the next one can begin is less than it cost. The Inventors' Show is the one that pays: held all the time it is worth less than a quarter of the taxes, and the city has no other festival then. On Hard it hardly pays at all: money is short there and the land is not.
- **Where it is found.** The hall's card has a button for each, with what it brings and the price on it, and says what one of them still needs ("A concert needs a stadium."); while one goes on, or in the rest, how many months are left. On a low screen the hall's card has one button **Festivals** among its deeds, and they get the card for themselves (`Info`, `fests`). The People card has a line "A festival brings more people: Concert +16 a month." with **Show it** when homes stand free for twice the newcomers of a month and one could begin today (`Festivals.hint`). It never opens by itself. A button takes no focus, so Space and Enter never spend.
- **What is seen** (`render/festival.js`): stalls, people and bunting on the free ground round the place; balloons over a fair, moving lights and notes over a stadium, fireworks over a landmark; round the University a tent, a small balloon and a sparking coil, round the Arena flags and a running track of light (`FairFestival` in `render/sprites-fair.js`). Holding one closes the card and moves the map there. All of it is drawn with the things that move, so nothing is painted again and nothing runs when there is no festival; zoomed out the lights grow, so that they can be seen. A banner tells the beginning and the end with the residents it brought ("New residents: 52."), and hearts rise from the houses.
- **One more kind** is one entry of `FESTIVALS` with its texts, and a look in `render/festival.js` if it needs its own.

## Disasters

Disasters start with the Town (`DISASTER_MILESTONE`), `DISASTER_GRACE` 6 months after the title, which opens the fire station and the embankment and says so in one line (`disastersOn`). A village has none; one of an older save keeps its station and its walls, a fire that burns in it ends in the usual way, a flood that was announced does not come. What the next title asks for does not burn within `PROJECT_SAFE` 12 months of being built, given its level or rebuilt (`b.safe`, `keepSafe`): a fire cannot take the school a village has saved for. How often they come depends on the difficulty (`fireBuildings`, `floodYears`), and a fire on the size of the city.

- **Fire.** The rule a child can say: *everything with a roof burns, and a fire goes to what touches it; near a fire station it stays small.*
  - **How often:** every month a fire starts with a chance of (buildings that can burn) / `fireBuildings` of the level, at most `FIRE_CHANCE_MOST` 0.9 (`fireChance`), in a random one of them (factories `FIRE_FACTORY_WEIGHT` 3× as often). A town of 40 buildings on medium sees one a year, a metropolis one almost every month.
  - **What burns** (`burns` in `data/buildings.js`): everything but the green places (a park, a beach, trees), an embankment and a fire station.
  - **Where no station covers** the building it burns down to ruins after `FIRE_BURN_TIME` (16 s), and every `FIRE_SPREAD_EVERY` (5 s) the fire may jump (`FIRE_SPREAD_CHANCE` 0.3) to a building that **touches** it, side by side (`touching`): a road, a free lot and all that does not burn stop it. In a town of 150–700 residents such a fire takes one or two buildings, four at the most in nine cases of ten, seven at the worst, and the town is back in one to three months with "Rebuild all"; no such town had to be rescued because of it, not even one with no money in hand. The banner says that no station is near and, from the second one in twelve months on, how many burned down (`city.burnt`).
  - **In a station's cover** (`isProtected`: a station that works, with its crew back) a fire never jumps and never burns a building down. The firefighters put it out and mend the building by themselves: it is out of work until the month ends (`b.mends`, `FIRE_MEND_MONTHS` 1, a 🚒 over it), for no money and no tap. There is no alarm; the banner tells of it once in `FIRE_TOLD_AGAIN` 12 months (`city.firesTold`, `b.calm`), else it is only seen on the map. So a big city with good cover hears of a fire once or twice a year, though it has five to eleven.
  - **Who comes:** the stations covering the building are tried nearest first. An upgraded station whose helicopter is free sends it: it rises from its roof pad (`HELI_PAD`) to `HELI_ALT` at `HELI_CLIMB`, flies straight at `HELI_SPEED` (8 tiles/s), pours water for `EXTINGUISH_TIME` (2 s), flies back and lands; else a station within 8 tiles whose truck is free and with a road path sends the truck, which drives there at `TRUCK_SPEED` (5 tiles/s), sprays for `EXTINGUISH_TIME` and drives back. When all of them are busy, the building is saved at the end of its 16 s all the same.
  - **Where a station is missing:** with the Fire Station in the hand a 🔥 stands over every building that no station would come to (`unprotected`), the ones its ghost would cover lose it, the ghost's tip and the way-out card's button count them alike, and a line over the toolbar says what the sign means.
- **Flood:** in the spring months (March–May) a flood starts with a chance of 1 / (`floodYears` × 3) a month. **It is announced a month before** (`announceFlood`, `city.floodNext` with its month and reach): with buildings in danger as the trouble `rising`, whose card counts them, says what the repair would cost and builds the wall with one button (or says that homes at the very water cannot have one, and then waits for its chip to be tapped); with nothing in danger as a plain alert. The water spreads `FLOOD_REACH_MIN`–`MAX` (2–3) tiles from every water tile over land (an embankment is neither flooded nor passed), rises over `FLOOD_RISE_TIME` (6 s), stays `FLOOD_HOLD` (10 s), and goes down over 6 s. Every building it reaches is damaged (an embankment, a harbour and a beach never). Roads stay usable.
- **Damaged** buildings give no jobs, effects or homes until repaired (what the firefighters mend is ready by itself; what a flood damaged costs half the price, from the card, or all of them from the way-out card; when the money is short as many as it covers, the homes people wait for and their work first; with no money on credit, Troubles and the ways out). A banner and a sound announce every flood and every fire that no station comes to.

## Difficulty

| | Easy | Medium | Hard |
|---|---|---|---|
| Starting money | $8 000 | $5 000 | $3 500 |
| Newcomers by the highway | 4 a month | 2 | 1 |
| Taxes | ×1.2 | ×1.0 | ×0.85 |
| Upkeep | ×0.8 | ×1.0 | ×1.2 |
| A fire: one a month per … buildings that can burn (`fireBuildings`) | 900 | 500 | 220 |
| A flood, on average | every 4 years | every 2 years | every year |
| Months in debt and losing money before the region helps | 6 | 4 | 3 |
| It leaves (the first time) | $3 000 | $1 500 | $500 |
| Fewer newcomers after it | 2 a month for 6 months | 4 for 12 | 6 for 24 |

The difficulty is picked on the start screen and in the "New city?" question, and remembered in `localStorage` (`cityBuilder.difficulty`). A saved city keeps the difficulty it was started with.

## Controls

**What a tap means** (`render/pick.js`): the building **whose picture** is under the finger, the front one first, by its painted pixels (`Renderer.paintedAt`), so the grass beside a tower opens nothing and a tree in front hides what is behind it. A sign over a building (☹, 👥, 🔧, a wish's face) belongs to it: a wish's face leads where the wish's chip leads. Only where no picture is, the tile counts. The Bulldozer means the same building; the tools that build keep the tile. A mouse that moves outlines the building a click would open, or in orange the one the Bulldozer would take, with its name and what comes back beside it. The card that opens moves the map as little as it must for its building to be seen beside it (`besideCard`).

- **Desktop:** pick a tool in the toolbar or by its key (R, H, S, F, O, D, P, W, N, G, M, C, I, E, K, T, U, Z, V, A, Q, X, L, B — by the key's place, `KeyR` etc., so they work on a Russian layout too; the same key again drops it). Left click builds (the ghost centred on the pointer shows where, green or red, with the price); with Road, Embankment, Plant trees or Bulldozer a left drag draws a line. With no tool, a click opens a building's card and a left drag pans; with a building tool a left drag pans. Right (or middle) drag or the arrow keys pan (`PAN_KEY_SPEED`), the wheel zooms at the pointer. Space stops / restarts time, `+` / `-` change the speed. Esc drops a line or a pending ghost, then the tool, then closes the card or the budget, then pauses.
- **Touch:** the split-screen joystick scheme of the other games does not fit a building game, so the map is handled like a map app: **one finger** taps to build (with a tool) or to open a building's card (without one); with the Road, Embankment, Plant trees or Bulldozer tool a one-finger drag draws a line, otherwise it pans; **two fingers** always pan and pinch-zoom (a line being drawn is dropped). Anything bigger than 1×1 shows the ghost first with a ✔ / ✖ bar; another tap moves the ghost, ✔ builds. The Bulldozer marks a building with the first tap and takes it with the second, or with ✔; roads and trees go at once. On coarse-pointer devices Start / Continue request fullscreen.
- Menus: arrow keys move the focus between the visible buttons, Space / Enter press the focused button (the default one when nothing is focused), Esc in the pause dialog continues.
- Mouse cursor: hidden in fullscreen while still (`core/cursor.js`).
- Updates: a new deploy reloads the page only on the start screen (`core/update.js`). Offline: once opened online (or once the gallery has been opened), the game starts and plays without a network — `sw.js`, generated by `tools/sw-build.js`.

## Save and records

- The city is saved to `localStorage` (`cityBuilder.save.v1`: the city object with the terrain and roads as digit strings) every in-game month, on pause, on a milestone, on Main Menu and when the page is hidden. One saved city at a time; New City asks before overwriting it.
- A save of an older version loads and goes on: a building's `up` of `true` or `false` becomes 1 or 0, missing `stats.draw` and `stats.turnedAway` are filled with 0 (`Storage.loadCity`); the fields of a building that is closed, new, or waited for, and those of the rescues, are absent and mean no. The titles' fields: `city.titledAt` (the month of each) and `city.goal`; the wishes': `city.wishes` (the open one, when the next may come, the good news) and `had` and `asked` of a building, all absent in an older save, which learns in its first month what its houses have. The last festival: `city.festival` (its kind, its building, the month it began, whom it brought, whether it is over), absent before the first one. The land: `city.mapKind` (a save without it is `river`; its terrain is never touched), `city.planted` (the young trees with their month), `city.floodNext`. The fires: `mends` (the month a saved building is in order again) and `calm` of a building, `safe` (the month from which a project can burn), `city.burnt` (the months of the last burnt ones) and `city.firesTold`; `city.stalled` (the month ends the city has stood still); `city.trains` (`day`; absent: they move in); all absent in an older save. The stars: `city.stars` (which it holds, what was last told) and `city.safeFrom` (the month of the last loss; a save without it counts from the month it is loaded in, nobody knows what burnt before). The last stretch: `city.box`, `city.boxTold`, `boxed` and `gone` of a building, `halls` and `fresh` of the World Fair, all absent in an older save; an older Metropolis gets the new list, and the landmarks it has go on working. The picked kind is `cityBuilder.map` (`random` at first). `city.rules` (`RULES_VERSION`) is the version of the rules a city was started under; raise it when old and new months cannot be compared.
- Records (`cityBuilder.records.v9`; `v1` … `v8`, from the rules before the newcomers, the crowds, the seven titles, what the city lives on, the wishes, the towers and the land, the festivals and the bigger titles, the fires that grow, the stars and the World Fair, are left in the browser and not shown): for each kind of map and difficulty the fewest in-game months to each title, the biggest population and the most stars held at once, with `helped`, those reached with the region's help, marked 🤝. A cheated city, or one started under older rules, never updates them (`Storage.counts`).

## Languages

English (default), Russian and Swedish, like `world-aviation`: every text goes through `tr()` (`core/i18n.js`), the static texts of `index.html` carry `data-i18n` (their inner HTML is the key) or `data-i18n-title`, and the translations live in `data/lang-ru.js` / `data/lang-sv.js`. Texts passed to `tr()` through a variable: the building and tool names and descriptions, house level names, milestone names and the projects' `choice` lines (`data/`), month names and difficulty texts (`ui/screens.js`), the reasons a thing can't be built (`sim/build.js`), the happiness parts and the parts of the newcomers (`sim/city.js`). The choice is remembered as `cityBuilder.lang` (first visit: the gallery's choice, then the browser's language, then English). City names are place names, the same in every language.

## Sound

Synthesized with Web Audio (`core/audio.js`, played only by `ui/sounds.js`): build thunk (bigger for big buildings), road click, bulldozer, error buzz, coins at the monthly tax, a chime when a house grows, fire alarm, burning down, the water spray, flood rush, repair, milestone fanfare and a longer one for the Capital, an upgrade (a thunk and a rising chord), the helicopter's rotor when it takes off, debt warning, the region's help, closing and opening a building, a soft knock for a new wish and a small tune when it is granted, a march for a festival, fireworks, and a soft city hum while playing that grows with the population. Sound On / Off on the start screen and in the pause dialog (`cityBuilder.sound`), through one master gain.

## Cheats (keyboard only, for testing)

Each shows a banner and marks the city as cheated (no records):

- `1` — the next title (and the buildings it unlocks), `2` — Metropolis, `3` — the Capital with the end of the game
- `4` — another wish
- `5` — +$10 000
- `6` — start a fire at a random building
- `7` — start a flood
- `8` — every house fills up and grows one level
- `9` — every building gets its highest level (free)
- `0` — unlock every building

## Performance

The aim: a city of 15 000 residents (650 to 700 buildings of every kind and level, 60 cars) stays smooth on a mid-range phone, and next to no work is done when nothing moves. **The targets**, on a phone's screen (844 × 390 at pixel ratio 2.5) with Chrome's CPU slowed 4 times: 55 frames a second or more in every case, no frame's JavaScript over 50 ms (the month's step included), under 120 MB in canvases at any moment.

**What is remembered, and what makes it out of date.** A change of the city sets one of three flags in `run` (`sim/state.js`); `refreshStats()` (`sim/city.js`, called every frame) is the one place that takes them back, and then it counts `run.rev` up. Everything that is drawn or shown follows `run.rev`.

| Flag | Set it when | What is worked out again |
|---|---|---|
| `run.linksDirty` | a road, a building or a tree is built or removed, a young tree has grown | the connected roads, then all of the next line |
| `run.happyDirty` | a building's state (damaged, burning, in ruins, closed, another level), a house's level or residents, or the tax changes; every month | the effect maps, every house's happiness, then the next line |
| `run.statsDirty` | only who works changes (a fire jumping to a neighbour) | population, jobs, unemployment, workers, the newcomers; `run.rev` + 1 |

**A new rule that changes the city must set one of them** (or, for something only the picture shows, like a helicopter leaving its pad, count `run.rev` up itself). `tools/cache-check.js` finds a forgotten one.

- **Effect maps** (`sim/city.js`, `updateEffects`): per kind of building the strongest effect on each tile, the number of factories reaching it and the fire stations' cover. A house's happiness (`happinessOf`) is a few look-ups instead of a question to every building. They are made again only when the list of working buildings with an effect differs from the last one; the visitors are shared out again when that or the residents of a home changed, and a kind's map is written again only when one of its services gives something else than before. A new effect on houses belongs here, not in a loop over `city.buildings` per house. `uniMap` (which tiles a university reaches) is filled with them and `recount` asks for them before it counts the jobs, so an office's desks follow a university that is closed, burns or moves. The land's maps (`updateNature` of `sim/nature.js`: water near, trees near) are made again when the terrain differs from the copy they were made of, so whatever cuts or grows a tree needs no call of its own. The House tool's tint (`tintOf`) is kept with `run.rev` and worked out only while the tool is in the hand.
- **The scene** (`render/scene.js`): the code of every ground tile, the objects with their bounds and the drawing order. Made again when `run.rev` or the flood's step changes; it compares with the last one and returns the rectangles that look different. When only a few tiles changed (a house built) it looks at those tiles alone, and when the water of a flood came a tile further, at the tiles between (`tideTiles`); an object with another look takes the place of the old one in the order.
- **The painted layers** (`render/render.js`): two canvases with a margin of 96 px round the screen, the ground (with the flood and a tool's grid) and the objects, so a reach, an outline or a ghost's tiles come between them. A frame copies them. Out of date: the scene's rectangles (only those are painted), the map moved past the margin (the canvases are shifted, the strips painted), another zoom (stretched while it changes, painted sharp 140 ms after), a tool taken or put away (the ground, for its grid), a resize or the page coming back from the background (all).
- **Painting is spread over frames.** What is out of date waits in `todo` as parts of at most 288 device px, and each frame paints for 4 to 9 ms (`PAINT_MS`; 26 ms after a jump to another place): what is on the screen first, a wrong part before a soft one, the middle first. No part is begun that would not be done in time, and a frame that is late already leaves it to the next one. An image that is missing is made in a frame of its own. A part is always painted whole, so nothing flickers: until its turn it shows what was there, stretched, or the overview. After a pinch the whole phone screen is sharp again in one to two seconds on the slowed phone, the middle at once.
- **The overview**: the whole map in two small canvases (half a device px per world px, 5 MB), painted a little each frame after the first picture. What comes into the layers from outside is filled from it, so a fast drag or a zoom out never shows a hole.
- **The image cache**: one image per look and zoom step (2^¼ apart). The screen, the layers, the overview and the images together stay under 104 MB (`CANVAS_BYTES`), of which the images always get 24 MB; the biggest and longest unused go first, but none that the frame in work needs. The overview's small images stay for good; each has a mask that says where the look has something and where nothing shows through it.
- **The month's end** is one frame's work for the simulation; the map follows one frame later (`LATE_MS`), so the two never add up. The same after any change of the city that took long to work out (a flood that damages a street), and the alerts under the bar always follow a frame later.
- **What moves** (cars, fire trucks, flames) is drawn over the objects, and then the objects standing in front of it are drawn again over its small rectangle (`Scene.inFront`). Only those that have something there, by the masks; a car that is wholly hidden is not drawn at all. Ripples, smoke, planes, helicopters and icons are drawn live. Buildings, trees, cars and fire trucks (per colour and heading) and icons are cached images.
- **A frame is skipped** when nothing it depends on changed (`viewKey` and `run.time` in `Renderer.draw`): time stopped, the menu, the pause. A city where only the water moves is drawn 20 times a second.
- **The page:** the HUD, the toolbar, the price tip and the cards write to the page only what differs from what they show.

**Measuring.** `node --experimental-websocket tools/cdp.js city-builder/tools/perf-check.js <out-dir> --port <port> --limit 400` builds the seeded cities of `tools/perf-city.js`, prints per case the frames a second, JavaScript ms a frame (average / 95th percentile / worst), its parts and the canvases' memory, and per city the cost of a month, a build, a save and the opening of a saved city. It takes about a minute and a half and **fails when a target is missed twice in a row**. `--quick` after the out-dir: the four dearest cases, about 25 s; `ALL=1`: every case of every city; `CASES=metropolis/phone/1x` picks cases, `PARTS=1` adds a profile by function, `ONCE=1` measures no case twice, `GAME=<index.html of an older copy>` measures another version. Compare runs on one machine only, with nothing else running on it.

**On a real phone** (2026-12-27, after session G3; POCO X6 Pro, Chrome 159, held upright, canvas 1015 × 1760; the same cases through adb): the capital 57 to 60 frames a second, 2.4 to 4 ms of JavaScript a frame, worst 25 ms, first picture after 0.3 s. For a phone three times weaker its processor was slowed 5 times (then a month's step takes 15.4 ms and not 5.1; 3 times is not enough, because the phone raises its clock): 58 to 60 frames a second, worst 35 ms, first picture after 1.2 s; every target met. The graphics chip cannot be slowed. With twice the pixels as well: 54 to 59, and one frame of 108 ms while zooming. So a weak graphics chip would show first in a fast drag and in zooming.

**The capital** (`perfCity('capital', seed)`): 636 buildings on both banks and 16 000 residents, every service at every level, the hall, the three landmarks, the World Fair with its six halls, the Old Town Square and the Central Station. Every building of it is a real one of the game now. A look that no building has yet would stand there as a *stand-in*, an entry of `BUILDINGS` without price, upkeep, jobs or effect, that steps aside when a session gives the game the real one; the capital's `digest()` changes with it.

The figures of 2026-12-26, the same game (session T1's rules) with the renderer before and after session P2, the first measurement of each case, one run after the other (frames a second · average JS ms a frame · the worst frame, ms · MB in canvases):

| The capital on a phone | Before | After |
|---|---|---|
| ▶, with the first month after the page was opened | 53.9 · 8.7 · 128 · 55 | 55.0 · 5.5 · 82 · 64 |
| ▶▶▶ | 57.4 · 9.0 · 92 · 55 | 59.0 · 5.7 · 42 · 67 |
| zoomed right out | 47.9 · 12.4 · 89 · 57 | 53.2 · 10.7 · 39 · 69 |
| the happiness faces | 58.2 · 10.2 · 64 · 57 | 59.1 · 7.0 · 37 · 69 |
| a fast drag over the map | 58.6 · 6.1 · 45 · 58 | 59.5 · 6.9 · 30 · 70 |
| a pinch through all zooms | 44.9 · 12.7 · 391 · 129 | 52.2 · 9.2 · 43 · 105 |
| a tool in hand | 58.1 · 9.6 · 56 · 158 | 55.3 · 9.0 · 58 · 104 |
| a house built or sold five times a second | 49.9 · 9.7 · 51 · 158 | 53.6 · 6.2 · 43 · 104 |
| six fires and a flood | 52.8 · 11.9 · 80 · 157 | 54.1 · 7.6 · 49 · 103 |
| Desktop: ▶▶▶ / a pinch | 57.7 · 7.7 · 114 · 23 / 41.3 · 13.4 · 332 · 74 | 56.8 · 7.4 · 89 · 34 / 50.2 · 11.2 · 55 · 55 |

Measured again, all but two phone cases met the targets: building (53.7) and the fires with the flood (52.7) stayed short of 55 frames a second. The figures move by up to a third with what else this machine does; on a quieter one, before T1, every case met them. The month's step takes 17 to 20 ms (worst 28), something built 7 ms, the save 6 to 12 ms (143 KB) once a month; none of the three was changed. A saved capital shows its first picture 1.4 to 1.8 s after the page is opened.

What the city lives on (E1): a frame as before (the metropolis at ▶ on a phone 5.2 → 4.9 ms, the mean of two runs); with the harbour in the hand and the shore tinted 6.6 ms. The month's step is about a tenth longer (22.9 → 26.0 ms on the phone, 22.8 → 26.1 ms on the desktop, two noisy runs; in Node 6.6 → 6.9 ms, the best of seven).

With E1's buildings and the towers and hospitals of session H1 the same capital has 15 600 residents and meets every target of `--quick` in two runs of three: the fires with a flood are at the edge (52.5 to 56.4 frames a second). Its month's step takes 12 ms (worst 16). A metropolis with four hospitals, 100 towers and 14 000 residents, measured before P2's renderer: ▶ 6.2 ms a frame, zoomed out 10.3, dragging 6.0, 57 to 60 frames a second.

The land (S3): with the House tool in the hand, a colour on every free lot, the capital on a phone runs at 59.7 frames a second, 5.4 ms a frame and 31 ms at worst (before: 58.9 · 6.6 · 39), the metropolis at 58.9 · 6.0 · 43 (57.8 · 8.5 · 44). The tint is worked out once for every change of the city, about 1 ms on this machine; the maps of the water and the trees follow a changed tile alone, and a month in which trees grow up costs no more than another. All cases measured meet the targets.

The fires that grow (S5): six fires and a flood, the case that was at the edge, the game before it (with the festivals) and after it in turn, three times, on a machine that did nothing else: 49.8, 55.9 and 56.0 frames a second before, **57.6, 57.7 and 57.5** after; ms of JavaScript a frame 12.8, 10.1 and 9.6 before, 9.0, 8.5 and 9.1 after, of them the simulation 1.8–2.2 and 0.7. What it was: every frame of rising water looked at every building, each fire looked for its station in every frame, the whole map was compared again for each tile the water came further, and the painting began a part in a frame that had no time left.

The festivals (F1): without one a frame costs what it did (two runs, the capital on a phone at ▶ 4.7 → 4.7 ms, zoomed out 9.0 → 8.9, the month's step 13.5 → 13.4 ms). With one in the middle of the screen the capital's frame takes 2 to 4 ms more and the frames hold: a street fair 58.2 frames a second · 9.3 ms, a concert 58.1 · 7.4, City Day 58.5 · 8.7.

The tool in the hand when a month ends (G3): this frame did the month's step, the HUD, the toolbar, then the tip of the ghost, which asked for its own width and so made the browser lay out the whole page. **The tip and the strip of the tint wait for the next frame now, like the map, and the tip's place is given to the styles (`--x`), not measured.** The worst frame of `capital/phone/tool`, before and after in turn, four times: 62.9, 51.9, 46.5, 50.6 ms · **35.2, 34.7, 36.7, 32.0 ms**.

The Central Station (G3): its picture is made without the train; the train is an image of its own, drawn among what moves, cut at the mouths of the two tunnels, with the right tunnel drawn over it. It stands, leaves and comes back once in 26 s. With it in the middle of the screen the capital on a phone runs at 59.5 frames a second and 7.5 ms a frame, as without it.

The stars (S6): nothing new runs in a frame, their figures are worked out when `run.rev` or the money changes. Before and after in turn, on a machine that six other processes kept busy: building five times a second 53.1–56.6 frames a second before, 52.8–55.9 after; the fires with a flood 56.1–57.0 and 54.9–56.1; a pinch through all zooms 52.7–58.2 and 53.3–56.9; the month's step 15.8 ms and 15.8–16.3. On a quieter one every case met its target (building 55.5, the pinch 57.9, the fires with a flood 56.7). Building and the pinch are the two cases nearest the limit.

What a newcomer sees (U2): building had lost 1 to 2 frames a second, all of it in the one frame after a build. Each `body:has(…)` rule of `styles.css` made the browser work out the style of the whole page after a change of a single figure in the HUD: 4 ms a build before U2, 8 with its rules. They are classes of the body now (`has-card`, `has-goal` …, the observer `shownNow` in `game.js`), and it takes 0.2 ms: **no `body:has(…)` in the styles**. And the picture of the building under the mouse is made again only when it, or what stands in front of it, changes, not after every build (2 ms). Before U2, with it and after the repair in turn, three times: 56.6, 56.8, 57.5 · 56.2, 54.7, 55.6 · **58.9, 59.1, 57.5** frames a second.

**Known and not done:**

- *The first month after the page is opened* took 70 to 100 ms: its sounds (`ui/sounds.js`) and the save (`game.js`) ran for the first time in the frame of the month's step. Both wait for the next task now (`setTimeout`).
- *The dialog of a new title* froze for about 450 ms when it opened for the first time, most of it the first layout of its texts (the emoji font is loaded then; the line with 🏆 costs the most). `warmUp()` of `ui/screens.js` lays it out once unseen in the menu, and `Screens.show` sets `scrollTop` a frame later.

## Testing recipes

- Headless logic: load `constants.js`, `data/buildings.js`, `data/milestones.js`, `core/utils.js`, `core/events.js`, `core/storage.js` (with a `localStorage` stub) and every `sim/` file into a `vm` context, then `newCity('medium', seed)`, `applyLine('road', lineTiles(...))`, `placeBuilding(type, x, y)`, `upgrade(b)` and call `cityUpdate(0.1)` / `trafficUpdate(0.1)` in a loop (100 calls = one month).
- In the browser (`tools/cdp.js`): `localStorage.clear(); I18N.set('en'); document.getElementById('newBtn').click()` starts a city; the same functions build it; `city.cheatUnlockAll = true; city.money = 1e6` opens everything; `Renderer.centerOn(u, v, zoom)` moves the camera; `startFire(b)` / `startFlood()` start a disaster.

- The caches (`tools/cache-check.js`, plain Node, run by `run-order.sh`): seeded cities live for some months under a careless player, fires and floods, and after each step the happiness, the stats (with the newcomers) and the map's picture and scene are compared with the same thing worked out the slow way, and the drawing order is checked pair by pair. Run it after a change of a rule that touches happiness, of `sim/` state or of `render/`.
- The balance (`tools/bot.js`, plain Node, run by hand): a bot plays whole cities through the game's own functions under some fifty profiles that take different sides of the game's choices (careful, greedy, no parks, no fire stations, a 5 % or a 14 % tax, shops only, each title's other project, no hall, no landmark before the title asks, no wish answered …), each × 3 levels × 5 seeds in six worker processes, and prints per profile and level the month of each title, the real minutes, the money, the rescues and months in debt and what was built; a second table has the titles: the month of the Capital, the money in hand at each title in months of the balance, the longest gap between two, how long a title's residents waited for its project (`held`), the ten minutes of play with the most months without a build and the builds up to the Capital; a third the ways back of the profiles that make a mistake on purpose (`early`, `taxShock`, `smoke`, `broke`, `brokeWait`, `exodus`, `burnt`, `flood`) against the careful city of the same seed. `node city-builder/tools/bot.js` takes some 20 minutes, `--quick` (2 seeds, 240 months) about two; `--profile a,b`, `--difficulty`, `--seeds`, `--months` narrow it; `--buys` lists every big purchase with its month and the money left; `--trace <profile>` prints one city year by year, `--timeline <profile>` the city at minutes 1, 5, 15, 30 of play; `--list` the profiles; `--json` the rows for a diff. **Run it before and after every change of a rule or a number, and put both tables into the report.** A profile is one line of `PROFILES`: add one for each side of a new choice and one that ignores the new rule (it must lose something). `--set NAME=value` (a number of `constants.js`) and `--eval "BUILDINGS.park.upkeep = 15"` or `--eval @file.js` play a what-if without touching the game's files. The money the bot keeps in hand follows the size of the town: `RESERVE_EACH` $5 a resident, `RESERVE_LEAST` $200 at least, up to the profile's own figure; with one figure for every town a careful village on Hard saved for years and stood still. `stars` works for the five stars, before and after the Capital, and a table of its own has the stars of every profile. The profiles `industry`, `offices` and `tourism` live on one thing each, `noEarn`, `noOffice` and `noE1` do without; `earn%` in the second table is the share of the harbour and the hotels in the income at Metropolis, `quiet` the longest run of months with nothing sensible on offer in any city, title by title. The column `wait` is the longest run of months in which the profile had nothing to build / in which nothing sensible was on offer to any player (`offer()`): a long second figure is a fault of the game.
- The way out of a mistake (`tools/recover-check.js`, plain Node, about a minute in 6 processes, run by `run-order.sh` after the others): twenty-nine mistakes on three levels, each in twelve towns of the bot (`careful` and `noWishes`, seeds 1–6), six new cities or six cities of towers, about 900 in all (all the money into homes or roads, factories among the homes, a 20 % tax, no work, stations the city cannot keep, a quarter burnt or flooded, ten in a row burnt with no money, the road cut, everybody gone, one park for a whole town, levels and hospitals a town cannot keep, a centre of towers burnt down, every hospital sold, ten hotels for a few sights, offices with no university, a port with no factory or closed …; and one where the player does nothing), each repaired only through the first row of the way-out card (`takeWay(wayOut(troubles()[0])[0])`) or the first button of a building's own card, or what the People card asks for, and the months until the city is well again: money in hand, a balance above 0, and as many residents as before, or 85 % of them and still growing (why: the head of the file). `--table` has the months of each mistake, `--trace --case … --town "careful 3" --level hard` one city month by month, `--seeds 7,8,9` other towns. A new rule a player can get wrong gets a case.
- What the ways promise (`tools/wayout-check.js`, plain Node, about 45 s, run by `run-order.sh`): every trouble on three levels, every way against what the next month brings; the loops that must not pay (build and undo, moving to and fro, closing over the month's end, opening a station when it burns, living on the region's help, a repair on credit whose debt is left to the region, selling what was rebuilt); what a building with levels costs to undo, rebuild, move and sell; that a harbour, a hotel and their levels bring what the ghost and the card said, and the budget's rows add up; the towers' pace, a burnt tower and its people, a city that loses its hospitals; the fires (without a station only to what touches and never to what is green, in a cover eight at once are put out and mended for nothing); an old save played on.
- The wishes (`tools/wishes-check.js`, plain Node, about 10 s, run by `run-order.sh`): what is asked for can be done, doing it grants it, left alone it goes away for nothing, no loop pays, every text is in the three languages, an old save plays on. Add a case for every new kind.
- The festivals (`tools/festival-check.js`, plain Node, about 15 s, run by `run-order.sh`): each kind brings what its button says and no more, when it is refused, the loops that must not pay (the place undone, the hall sold and built again, a save loaded in the middle), the tax over 9 %, the texts, a save without one. `CASES=capital/phone/fair,capital/phone/concert,capital/phone/cityDay` of `perf-check.js` measures them, the group `festivals` of `stage-shots.js` shows them.
- The stars (`tools/stars-check.js`, plain Node, about 20 s, run by `run-order.sh`): each star at its limit and one below it, on three levels; what is a loss and what is not; a star that goes and comes back is not told every month; help on Hard; the records by map and level, a save without the new fields, the texts. The groups `stars` and `places` of `stage-shots.js` show them on the screen.
- The tap (`tools/tap-check.js`, a steps file for `tools/cdp.js`, about three minutes, by hand after a change of `render/` or of what a tap does): a Village, a City and a Metropolis of the bot, on a phone and a desktop. It paints the buildings once more by itself, so it knows what is seen at every pixel, and taps the middle of what is seen: 95 % must open the right card, grass and trees nothing, a sign what it is about; that the mouse and the Bulldozer mark what they mean; what one question costs. `STAGES`, `DEVICES`, `TAPS` narrow it, `GAME=<index.html of an older copy>` measures another version.
- The last stretch (`tools/fair-check.js`, plain Node, about 15 s, run by `run-order.sh`): all 720 orders of the halls, their least and most, the fair closed, burnt, moved, sold and undone, what the money box pays and what it never does, a place on a full map and its Undo, the square, older saves; `--saves <folder>` also plays saves made by an older game.
- The real choices (`tools/station-check.js`, plain Node, about 40 s, run by `run-order.sh`): both trains of the station by their buttons, their limits, closed, burnt, sold, undone and built again; one percent of tax against `whatIf` and against the city that takes it; every row of the list of upgrades bought, and what the next month brings beside the same city without it; older saves, also with `--saves <folder>`.
- The maps (`tools/map-check.js`, plain Node, about 9 s, run by `run-order.sh`): 200 maps of each kind have the highway's field, the lots for the airport, the landmarks and the harbour, land for the Capital, and the water and the forest their name says; a river map is still the old one. `--draw lakes 12` prints one as text. The bot plays them with `--map river,lakes,forest,plain`; its profiles `nature` and `inland` seek and shun the land's bonus, `riverside` / `embanked` / `beach` are the shore bare, walled and with beaches, `planter` plants a grove in every quarter.
- The logic in Node (`tools/sim-load.js`): `require('./sim-load')()` loads `constants.js`, the data tables and `sim/` in the order of `index.html` into a `vm` context with a seeded `Math.random` and an in-memory `localStorage`; `ctx.api` has the game's functions and `city` / `run`, `ctx.run('…')` evaluates in it.
- The stages on the screen (`tools/stage-shots.js`, a steps file for `tools/cdp.js`): the menu, a new city with its first steps, a street nobody wants, and the bot's city as a Village, a Town, a City, a Big City, a Metropolis and near the Capital, put into the page as a saved game, on a desktop (EN), phones in landscape (844 × 390 RU, 740 × 360 SV) and in portrait (390 × 844 SV and RU), with the cards of a house and of buildings to upgrade, the budget, every alert at once and the toolbar with every tool open. The group `fires`: the signs with the Fire Station in the hand, its ghost, both kinds of fire with their cards, what burned down, and by hand a station placed from the signs. It audits every picture: the smallest tap target as a finger finds it, cut texts, parts off the screen, panels that cover each other, a building's or a way-out card that needs scrolling, and that the budget's sum is what the month brings; `FAIL` lines and their number at the end. `node --experimental-websocket tools/cdp.js city-builder/tools/stage-shots.js <out-dir> --port 9341 --limit 500`: the parts of its groups go at the same time in `TABS` 6 tabs of the one Chrome, some 550 pictures checked in 2 to 3 minutes with `SHOTS=fails`; a last line with "ok" means that every part was checked, a fault gives exit code 1. `SETS=tools,desktop,phone,small,portrait,titles,troubles,ways,earn,tall,wishes,land,fires,festivals,stars,fair,places` picks groups. `tools`: every tool of the bar pressed by mouse and by finger, in a new city and in a late one. `earn`: the cards of a harbour, a hotel, an office and a factory in every state, their ghosts, the tinted shore, the budget with its rows, and a harbour built by hand. `stars`: the other side of the title card in every state of the five, the line under the bar, the messages, the dialogs and the records, and by hand. `fair`: the World Fair on the map with no hall to six, closed, burning and burnt, its card in every state, the money box on the card and the line, the square's ghost and card, a lot that must be cleared, and by hand a hall opened and undone, homes pulled down and put back. `places`: on an upright phone a tall card with a flood, a festival's words or a ⚠ sign, each in its own place. `tall`: an apartment block in every state on its way to a tower, a tower, the clinic and the hospital, a clinic's ghost and the People card of a city without land, and the block's buttons by hand. `wishes`: the wish beside two ⚠ chips, the goal line and a banner, folded, with the tool in the hand, met and thanked, every text of it, in three languages at both phone sizes, and by hand. `titles`: the Next title card in every state (saving, ready, no lot, landmarks, never, after the Capital), the title dialogs, the Capital's end and the ends of the toolbar in three languages at both phone sizes, and the way from the card to a building by hand. `troubles`: every trouble's card and the cards of a closed, burnt, flooded, smoking, new, crowded or useless building in EN, RU and SV at 740 × 360 and 390 × 844 (`LANGS`, `ONLY` narrow it); `ways`: the card and the deeds by hand, with a mouse and a finger. `saveAt(profile, level, seed, months)` of `tools/bot.js` gives such a saved city to any other steps file. The page saves its city when it is left: set `state = 'menu'; preview = true` before a reload that should keep what was put into `localStorage`.
- The drawings: `node --experimental-websocket tools/cdp.js city-builder/tools/look-sheet.js <out-dir> --port 9342` (half a minute) after a change of `render/sprites.js`, `render/sprites-city.js` or `render/sprites-fair.js`: sheets of every look (building, level, variant) on its lot at zoom 2, 0.8 and 0.22, all toolbar icons, all looks at the smallest zoom, and a street and a shore drawn by the game's renderer. It fails when a drawing touches the edge of its image (`SPRITE_HEIGHT` too low, or outside its lot), is empty, has more than 12 px of nothing over it, takes over 8 ms, or is not in the tool's `LOOKS`; it prints the memory of all the images. `ONLY=hall,clinic NEAR=4` draws a few of them bigger, `PICTURES=0` only checks.
- The speed: `tools/perf-check.js` (→ Performance). `perfCity('town' | 'metropolis' | 'capital', seed)` of `tools/perf-city.js` puts a page or a `vm` context into a repeatable city at once; `perfCity.digest()` is its numbers in one line, to compare before and after a change that should not touch the rules.

## Files

```
city-builder/
├── SPEC.md
├── spec/
│   ├── analysis.md     the game as it is, measured: ten findings with figures (session 0)
│   ├── plan-1.md       the design that answers it; S1 and U1 are built from it, the rest by plan 2
│   ├── plan-2.md       more to buy, an hour of play, no dead ends: the build plan, and how each session came out
│   ├── analysis-2.md   the second look: the finished game played and measured again
│   ├── plan-3.md       what a newcomer sees, real choices, the last stretch: the build plan in use
│   └── plan-3-last-stretch.md  the World Fair, Old Town Square, Central Station, the money box: the design of sessions G2 and G3
├── index.html          markup only, versioned <link>/<script> tags
├── styles.css
├── constants.js        tuning: map, camera, time, money, residents, happiness, disasters, decoration, difficulty table
├── game.js             main loop and the flow (menu, new / continue, pause, milestones, moving a building, cheats),
│                       gestures and keys turned into building, the per-frame update that runs sim/
├── data/
│   ├── buildings.js    the buildings and tools: size, price, upkeep, jobs, effects, unlock, key, texts, the levels, the room for visitors
│   ├── milestones.js   the titles: population, project, name, icon; the city names
│   ├── festivals.js    the festivals: where, what they bring, the price, the texts
│   └── lang-ru.js, lang-sv.js   translations
├── core/
│   ├── i18n.js         tr(), the language switcher
│   ├── utils.js        math, seeded random, tile hash, money / number text, canvas scale, frame limiter
│   ├── events.js       the event bus from the logic to sounds and banners
│   ├── audio.js        Web Audio engine, the sound recipes (Sfx), the city hum (Ambience)
│   ├── input.js        mouse, touch (tap, drag, pinch), wheel, keys held, fullscreen
│   ├── storage.js      save / load of the city, the difficulty, the records
│   ├── cursor.js       hides the mouse cursor in fullscreen while it is still
│   ├── icons.js        arrows, symbols and emoji drawn the same on every device, from data/icons.js (tools/icons-build.js)
│   └── update.js       picks up a new deploy, reloading only on the start screen; registers sw.js
├── sim/                no drawing, no DOM, no sound
│   ├── state.js        shared state: the city (saved) and run (rebuilt), tile helpers, def(b) with the levels
│   ├── mapgen.js       the random map of four kinds: water, forests, highway; newCity
│   ├── nature.js       the land: water and trees near a home, planted trees, how good a lot is, the tint of a tool
│   ├── roads.js        connection to the highway, roads around a building, road paths
│   ├── build.js        placing, lines, upgrading, demolishing and undo, closing, moving, repairing, rebuilding; checks and prices
│   ├── city.js         happiness, the crowds, the newcomers (cityDraw), the monthly update (moving in and out, growth, taxes, debt and the region's help, milestones), the clock
│   ├── economy.js      what the city lives on besides taxes: the harbour's goods, the hotels' guests, the offices' desks, the station's trains; what one percent of tax does; where a tool does well
│   ├── disasters.js    fires (spread, trucks, helicopters) and floods, announced a month before
│   ├── towers.js       towers round the hospitals, what a hospital at a place would bring, is the land used up
│   ├── stars.js        the five stars of a finished city: their figures, when one is won or gone
│   ├── titles.js       the next title: its projects, what they cost from here and when they can be paid, the goal, a free lot or one to clear, the residents' money box
│   ├── wayout.js       the troubles of a city and the ways out of them, with their figures
│   ├── fair.js         the World Fair's halls and the Old Town Square: figures, prices, what is held small
│   ├── upgrades.js     what can be upgraded now: a row for each kind and level, what it brings, the best bargain first
│   ├── stall.js        a city that stands still: what it lacks and the tool that helps
│   ├── wishes.js       the residents' wishes: the table of the kinds, when one comes, when it is granted
│   ├── festival.js     the festivals of the hall: price, rest, why not, what they bring
│   └── traffic.js      decorative cars on the connected roads
├── art/
│   └── flag-gb.svg, flag-ru.svg, flag-se.svg   the language switcher's flags
├── render/
│   ├── sprites.js      procedural isometric drawings: buildings and their levels, ruins, trees, cars, trucks, the helicopter, planes
│   ├── sprites-fair.js  the buildings of plan 3: the World Fair and its halls, the Old Town Square; the Central Station with its two trains, the looks of the Inventors' Show and the Games
│   ├── sprites-city.js  the buildings of plan 2, one function each with its level as a parameter: hall, clinic, office, harbour,
│   │                   hotel, amusement park, zoo, TV tower, beach, young tree, the third shop, park and factory, the tower house
│   ├── scene.js        what stands still: the ground's codes, the objects and their drawing order, what of them changed
│   ├── festival.js     what a festival looks like: stalls, people, bunting, balloons, lights, fireworks
│   ├── render.js       the canvas, camera, image cache, the painted layers, what moves, effects, ghost, tool icons
│   └── pick.js         what is under the finger or the mouse: a sign, a picture, or the tile
├── ui/
│   ├── screens.js      start menu, pause, milestone, the Capital's end, "new city?", records; date texts; menu keys
│   ├── hud.js          money, population and newcomers, date, title and its figures, speed buttons, alerts, ⚠ chips, banner
│   ├── toolbar.js      the build tools
│   ├── fair.js         the World Fair's part of its card, the words of the Old Town Square
│   ├── trains.js       the two trains on the card of the Central Station
│   ├── upgrades.js     the card "What can be upgraded now"
│   ├── info.js         the building card: what is wrong, the figures, the next level, close / move / demolish
│   ├── title.js        the Next title card, on its other side the five stars or the titles won
│   ├── wayout.js       the way-out card: a trouble, what comes of it, up to three buttons
│   ├── budget.js       the budget card: the tax slider and what it does, one percent less and more, last month
│   ├── steps.js        the first steps of a new city, then the goal line and the stall's line: the next title's project or the next star
│   ├── people.js       the People card: the newcomers, why they come and what to do
│   ├── wishes.js       the chip of the residents' wish, and who is marked on the map
│   ├── festivals.js    the festivals on the hall's card, the People card's line, their banners
│   ├── sounds.js       game events → sounds
│   └── fireworks.js    the fireworks at the Capital
├── tools/              for development, not part of the game
│   ├── run-order.sh    every check in one go
│   ├── sim-load.js     the logic in a vm context for the Node tools (seeded, what-if numbers)
│   ├── bot.js          a bot that plays whole cities under profiles: the balance table
│   ├── recover-check.js  mistakes made and repaired: no dead ends (Node)
│   ├── wayout-check.js   what the ways promise against the next month, and loops that must not pay (Node)
│   ├── wishes-check.js   a wish can be met, is thanked for once and cannot be farmed (Node)
│   ├── festival-check.js  a festival brings what it says and is not an endless button (Node)
│   ├── fair-check.js   the World Fair, the square, the residents' money box and older saves (Node)
│   ├── station-check.js  the trains, one percent of tax and the list of upgrades bring what they say; older saves (Node)
│   ├── stars-check.js  each star at its limit, what is told of it, the records (Node)
│   ├── map-check.js    every kind of map has room for a whole city (Node)
│   ├── tap-check.js    a tap opens the building whose picture is under the finger (cdp.js)
│   ├── stage-shots.js  pictures of the bot's city at every title, with an audit of tap targets and cut texts (cdp.js)
│   ├── look-sheet.js   every building, level and variant side by side at the game's zooms and as tool icons, and a mocked street;
│   │                   finds a drawing cut by its image, an empty or a slow one (cdp.js)
│   ├── cache-check.js  the caches and the drawing order against the slow way (Node)
│   ├── perf-check.js   what a frame, a month and a save cost, and the targets (a steps file for tools/cdp.js)
│   ├── perf-city.js    the seeded cities of the two
│   └── showcase-slides.js  the slides of docs/showcase.gif (tools/showcase.js)
├── README.md / README_RU.md / README_SV.md
├── icon.svg / icon-maskable.svg
├── icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
├── manifest.webmanifest
├── sw.js               offline service worker (generated by tools/sw-build.js)
├── docs/               showcase.gif of the READMEs, the owner's notes, the rules of the super mode
└── screenshot.png      the picture of the gallery's card, the last slide of the showcase
```
