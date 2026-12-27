# City Builder — plan 1: a city worth building

> **Status:** written in session 0; the owner likes all of it, with three changes ([owner's notes 1](../docs/owner-notes-1.md)): new buildings and levels are welcome (D9), about 60 minutes in the fastest successful play (D1), no mistake is fatal (D3). [plan-2.md](plan-2.md) works them in. Built: S1 and U1. **The sessions S2–S6 of § 6 are replaced by the table of plan 2 § 9**, which says what of §§ 3.2–3.6 stays as written.

The design and the build plan that answer [analysis.md](analysis.md). Read the analysis first (ten findings, one page). Every number here is a **start value**: the session that builds a rule tunes it with the bot (`tools/bot.js`) until the **bot targets** of its section hold, and writes the final numbers into `SPEC.md`.

## 1. What changes, in one page

Today the game has one recipe (house, road, factory, a park and a shop in reach, a school), it is over in ten minutes, money never matters and the map is scenery. After the plan:

- **The city draws people.** Newcomers are one flow for the whole city, a number in the HUD ("+18 a month"), made of five things the player can see and work on: the highway, free jobs, happy residents, the city's title, its attractions. Homes built ahead of the flow stay empty. The question is no longer "how fast can I click houses" but "what would bring more people here, and what can I afford".
- **Money is tight** for the first two thirds of the game: taxes are halved, services cost real upkeep, and the big things (a stadium, a university, an airport) are saved for.
- **Services get crowded.** A park is for 100 residents, not for ever. A dense centre needs many, or upgraded ones: the upgrades finally buy something, and "tall or wide" becomes a real choice.
- **The map matters.** Homes by the water and by the trees are happier; the shore floods, so it wants a wall; cutting the forest costs the bonus. Four kinds of map make four different cities.
- **A title needs a project the player chooses** (a stadium *or* a university; an airport *or* an arena), and between the titles the residents ask for things, one wish at a time.
- **Fires grow with the city**, so a dense centre needs its stations and a village does not.
- **After Metropolis:** stars for the city (fast, happy, green, safe, rich), a sixth title on the other bank of the river, records by kind of map.

It stays a small game: no new building, no new resource, no network but the road. Six rules are added, each one line on a card, and they work on each other: *people come for happiness and jobs → homes fill and grow → growing homes crowd the services → more or better services cost land and upkeep → upkeep needs taxes → taxes cost happiness.*

**Length aimed at:** Metropolis in 30–45 real minutes for a player who thinks (month 150–200 at 10 s a month, plus the building), a first title in the first two minutes, and an hour and more for the stars and the sixth title.

## 2. How an idea was judged

An idea went in only with an answer to each of these: **what does the player decide? what are the two or three good answers? when is each one right? how does a child see it on the map or in one line of a card?** And one more, from another game here: **which bot profile ignores the rule, and what does it lose?** A rule that an ignoring profile does not lose by decides nothing and teaches nothing.

| Rule | The decision | Good answers, and when | Seen as | Profile that ignores it → what it must lose |
|---|---|---|---|---|
| Newcomers (S1) | What to raise next | Jobs (cheap, capped) at the start; happiness (parks, shops, lower tax) while money is short; an attraction when there is $5 000+ | "+18 a month" in the HUD; the People card, a line per cause | `greedy` (homes ahead of the flow) → 50 % later; `careful` without attractions → 20 % later than `attract` |
| Tight money (S1) | Growth now or a reserve; tax level | 5–7 % to grow fast when poor in people; 12–14 % to save for a project | Budget card: "At 12 %: +$310 a month, −9 happiness, −2 newcomers" | `reckless` → months in debt, bankrupt on hard in some seeds; `lowTax` fastest but poorest, `highTax` richest but 10–20 % later |
| Crowded services (S2) | Tall or wide | Upgrade a service (money, no land) in the centre; build another (cheap, a lot) at the edge; stay at level 2 and spread (land, roads) | Service card: "Visitors 140 / 100: crowded, gives +11 instead of +15"; a crowd sign with 😊 | `crowded` (one park per reach as today) → Metropolis 35 % later; `tall` and `wide` both within ±20 % of `careful` |
| Nature (S3) | Where the homes go | By the water (+8, floods: wall it); by the trees (+6, keep them); inland with parks (safe, upkeep) | House card: "By the water +8", "Trees nearby +6"; lots tinted while the House tool is held | `inland` (stays 4 tiles from water, ignores trees) → needs a third more parks, 10 % later; `riverside` without walls → 15 % later |
| Projects and wishes (S4) | What to save for | Stadium (happiness for many, land 3×3) or University (no land, jobs, newcomers); Airport (newcomers, noise, land 4×8) or Arena | The title chip's card: "City: 👥 640 / 1 000 · a Stadium or a University ✘" | `noWishes` → 8 % later; `sport` and `science` both within ±15 % |
| Fires that grow (S5) | Protect or rebuild | No station in a village of cottages; one per dense district; a helicopter instead of four stations | Fires seen more often as the city grows; "🔥 burned down: 3 this year" | `noFire` → 12 % later on medium, 25 % on hard |

## 3. The rules in detail

### 3.1 Newcomers — the city draws people (session S1)

**The flow.** Once a month, after happiness is worked out, `cityDraw()` returns `{ total, parts: [{ text, delta }] }`:

| Part (the text on the card) | Value | Constants |
|---|---|---|
| The highway | 2, + the level's `draw` (easy +2, medium 0, hard −1) | `DRAW_BASE` 2 |
| Free jobs / Not enough jobs | (jobs − workers) / 5, rounded, from −6 to +6 | `DRAW_JOBS_PER` 5, `DRAW_JOBS_MAX` 6 |
| Happy residents / Unhappy residents | (average happiness − 50) / 5, rounded; the average counts every resident once; an empty city counts as 60 | `DRAW_HAPPY_PER` 5 |
| the title's name (Village, Town, City, Metropolis) | 2, 4, 7, 10 | `DRAW_FAME` [0, 2, 4, 7, 10] |
| the attraction's name | `draw` of a working building in `data/buildings.js`: Stadium 3 (Arena 6), University 3, Airport 8 (International 16). One of each kind counts, the strongest | — |

`total` = the sum, not below 0. It replaces `demand()`, `DEMAND_MIN`, `DEMAND_MAX` and the airport's `arrivals`.

**Who gets them.** The houses that are connected, not damaged, with room and with happiness ≥ `MOVE_IN_HAPPINESS`, the happiest first (ties: the older house). Each takes at most half of its free room (`ARRIVE_RATE` 0.5, at least 1) until the month's flow is used up. What is left over is `city.stats.turnedAway` ("drove on"). Leaving is as today (below `LEAVE_HAPPINESS` 20 a fifth leave).

**Growing.** A full house grows to level 2 at happiness ≥ 60 after 3 months, to level 3 at ≥ 75 after 6 months with a school in reach (`GROW_AT` [0, 60, 75], `GROW_AFTER` [0, 3, 6], replacing `GROW_HAPPINESS` and `GROW_MONTHS`); the unemployment limit stays.

**The first street never dies in silence.** Factory smoke −25 → −20 and `MOVE_IN_HAPPINESS` 30 → 25, so a house across the street from one factory (30) still fills, last in the line. A park works without a road (`isWorking` for a building with no jobs and no cover needs no connection; decision D4).

**Money.**

| | Now | Start value |
|---|---|---|
| `TAX_PER_RESIDENT`, `TAX_PER_WORKER` | 40, 40 | 20, 20 |
| Start money easy / medium / hard | 20 000 / 12 000 / 8 000 | 8 000 / 5 000 / 3 500 |
| Upkeep: Park / Big Park | 5 / 12 | 10 / 25 |
| Shopping Mall, Modern Factory | 20, 30 | 40, 40 |
| Fire Station / Helicopter | 50 / 120 | 80 / 200 |
| School / University | 80 / 200 | 120 / 320 |
| Stadium / Arena | 150 / 300 | 300 / 600 |
| Airport / International | 300 / 600 | 1 000 / 2 000 |
| Airport opens at | Metropolis | City |

**On the screen.**
- The HUD's population chip becomes a button: "👥 1 240 **+18**" (the flow of last month, red at 0). The title chip shows the figures on every device: "Town · 824 / 1 000".
- **The People card** (a tap on the chip; closes the building card and the budget). First line, the one decision, the first that applies:
  1. `turnedAway` > 0 → "Every home is full: {n} people drove on last month." **Build houses** (picks the House tool)
  2. workers without a job → "{n} people have no work." **Build a factory** · **Build a shop**
  3. average happiness < 60 → "The residents are not happy." **Show the faces** (switches the 😊 overlay on)
  4. else → "Newcomers: +{n} a month."
  Then the parts, one line each with its +/−, then "Free homes: {n} places" and "Free jobs: {n}".
- A banner, at most once a year: "People want to move in, but every home is full."
- The milestone dialog and the How to play text say what draws people (two lines).

**Old saves.** `stats.turnedAway` and `stats.draw` are filled with 0 on load; nothing else is stored. A rich old city stays rich. The records move to `cityBuilder.records.v2` (months under the new rules cannot be compared with the old ones; the old key is left alone and not shown — decision D2).

**Tried before it is built.** `tools/whatif/arrivals.js` is this section as a prototype in the bot (`node city-builder/tools/bot.js --seeds 3 --months 480 --eval @city-builder/tools/whatif/arrivals.js`). With these start values, medium, 3 seeds:

| Profile | Village | Town | City | Metropolis | Real min | Money at Metropolis | Last month money was short |
|---|---|---|---|---|---|---|---|
| careful | 6 | 22 | 63 | 151 | 31 | $294k | 47 |
| attract (stadium, university, airport) | 6 | 22 | 63 | 116 | 24 | $45k | 89 |
| slow (a home a month) | 9 | 29 | 71 | 162 | 30 | $348k | 41 |
| greedy | 5 | 25 | 114 | 402 | 83 | $931k | 96 |
| lowTax 5 % / highTax 14 % | 6 / 7 | 24 / 23 | 70 / 70 | 153 / 172 | 31 / 34 | $89k / $653k | 86 / 33 |
| noParks / noFire / noSchool | 7 / 6 / 6 | 24 / 20 / 22 | 70 / 64 / 67 | 174 / 161 / 163 | 34 / 33 / 36 | — | — |
| careful easy / hard | 6 / 7 | 19 / 32 | 54 / 79 | 136 / 172 | 29 / 35 | $379k / $222k | 27 / 68 |

It already gives the length, three levels that differ, a tax that is a trade and attractions worth saving for. It does not yet make money matter after City for a player who buys nothing (careful: $294k) — that is what S2's upkeep per resident and S4's projects are for.

**Bot targets for S1** (medium, 5 seeds, unless said): careful — Village ≤ 8, Town 18–30, City 55–80, Metropolis 140–200; easy 10–15 % sooner and hard 10–20 % later than medium; `attract` 15–30 % sooner than careful with under $80k at Metropolis; `greedy` at least 50 % later than careful; `lowTax` not later than `highTax`, `highTax` with at least twice the money; careful and slow never bankrupt in 15 cities; the last month money was short ≥ 40 for careful. Delete `tools/whatif/arrivals.js` in the same change.

**As built (S1).** The numbers above are the final ones, but for these differences:

- **No half-a-house limit** (`ARRIVE_RATE` is gone): the newcomers fill the happiest home, then the next. Someone drives on only when every home people would live in is full, so the card never says "no homes" beside free ones. The months are the prototype's.
- **Stadium and University open at Town** (as S4's table has it, taken forward): between months 45 and 60 a careful player had 15 months in a row with nothing sensible to buy; now 2.
- **The HUD's number is the flow as things stand now**, not last month's: a factory built moves it at once. Orange while people find no home, red at 0.
- **The People card** asks for homes only while there are too few for the next month's newcomers, has a case of its own for free homes nobody wants, and names the attractions that may be built now. A second yearly banner says that nobody comes, and why.
- **A mistake can be put right** (the owner's note N3): demolishing gives back half of a building's price (`DEMOLISH_REFUND` 0.5) and the whole price of a road (`ROAD_REFUND` 1), also in debt. Without it all the money spent on homes with no work, or on roads, was a certain bankruptcy. `tools/recover-check.js` makes nine mistakes on three levels and repairs them: 1–12 months for most, 15–20 for a town at a 20 % tax with no parks and shops left, 28–47 for a town everybody has left.
- **Cities of older saves set no records** (`city.rules`): their months were won under the old rules.
- `cityDraw(tax)` and `averageHappiness(tax)` answer for another tax rate, for the budget card.
- Six homes with no work at all still stop at 3–6 residents, on purpose; now the HUD, the card and a banner say why.

The bot, 5 seeds (the month of each title; `wait` = the longest run of months with nothing to build for the profile / with nothing sensible on offer to any player):

| Profile | Level | Village | Town | City | Metropolis | Real min | Money at Metropolis | Money last short | wait |
|---|---|---|---|---|---|---|---|---|---|
| careful | easy | 4 | 16 | 52 | 132 | 28 | $381k | 22 | 13 / 2 |
| careful | medium | 5 | 20 | 61 | 149 | 31 | $294k | 44 | 28 / 2 |
| careful | hard | 5 | 27 | 74 | 168 | 34 | $208k | 62 | 33 / 2 |
| attract | medium | 5 | 20 | 58 | 115 | 24 | $40k | 80 | 12 / 11 |
| slow | medium | 7 | 26 | 68 | 156 | 28 | $365k | 36 | 13 / 3 |
| greedy | medium | 5 | 24 | 112 | 401 | 83 | $946k | 97 | 309 / 1 |
| lowTax / highTax | medium | 4 / 6 | 22 / 22 | 69 / 69 | 153 / 172 | 30 / 35 | $90k / $665k | 100 / 31 | 41 / 2, 31 / 2 |

No careful, slow or attract city went bankrupt on any level. Left for the later sessions: money piles up after City for a player who buys no attraction, and `attract` has 11 months with nothing to buy once it owns all three.

### 3.2 Crowded services — tall or wide (session S2)

**The rule.** A park, a shop, a school and a stadium serve a number of residents (`serves` in `data/buildings.js`):

| | Serves | Upgraded | Serves |
|---|---|---|---|
| Park | 100 | Big Park | 300 |
| Shop | 120 | Shopping Mall | 500 |
| School | 400 | University | 1 200 |
| Stadium | 2 000 | Arena | 5 000 |

A service's **visitors** = for every house in its reach, the house's residents divided by the number of working services of that kind that reach the house. Its effect is full up to `serves` and shrinks above it: `happy × min(1, serves / visitors)`, rounded. A house takes the best one of each kind, as today. A fire station has no limit (it covers an area). A level 3 house still needs any working school in reach.

**How it is worked out** (the effect maps of `sim/city.js`, see `SPEC.md` › Performance): a map of residents per tile and, per kind, a map of how many services reach each tile; each service sums residents / count over its reach shape; then the effect maps are written with the shrunk values. All of it in `updateEffects`, which must now also run when the residents changed (once a month and when a house grows: `run.happyDirty` is already set there). Nothing per house × per building.

**On the screen.**
- A service's card opens with its load: "Visitors: 140 / 100 — crowded. Gives +11 instead of +15." and, when an upgrade is open, the button **Upgrade · $500** with a now → after table (serves 100 → 300, reach 4 → 6, happiness +15 → +20, upkeep $10 → $25). Not crowded: "Visitors: 60 / 100."
- A house's card says "Park nearby (crowded) +11".
- With the 😊 overlay a crowd sign stands over every service that gives less than 80 % of its effect.
- The ghost of a park or a shop shows "would have {n} visitors" in the price tip.

**Old saves.** Nothing stored; an old dense city finds its parks crowded and its houses a little less happy. A level is lost only below `SHRINK_HAPPINESS` 25, so nothing shrinks; growth to level 3 waits for more parks.

**What each level changes:** nothing new (upkeep × the level's `upkeepMul` bites harder, because there are more services).

**Bot.** New profiles: `tall` (upgrades every crowded service before building another, homes only while level 3 is in reach), `wide` (no upgrade, no school, bridges allowed, parks and shops by the count), `crowded` (services by reach only, as today's bot). The bot's "does a house lack a park" becomes "is its park part below the full value".

**Bot targets for S2:** `tall` and `wide` both reach Metropolis within ±20 % of careful's month; `crowded` at least 35 % later or stuck below 3 000; careful's upkeep is 35–55 % of its income from Town to Metropolis and its money at Metropolis is under a year of income; careful still within Metropolis 150–210. Levers, in this order: `serves` (all four by one factor), `GROW_AT[2]` 75 → 80, upkeep.

### 3.3 Nature and the kinds of map (session S3)

**The rule.** A house with a water tile within 3 tiles: **By the water +8**. A house with at least 4 forest tiles in the 5 × 5 square round it: **Trees nearby +6**. Both are terrain, not buildings: they are never crowded, cost nothing, and are lost when the tree is cut or never there (`NATURE_WATER` 8, `NATURE_WATER_REACH` 3, `NATURE_TREES` 6, `NATURE_TREES_MIN` 4). Two tile maps hold them; they are made again only when the terrain changes (a counter in `run` counted up where a tree is cleared), then `run.happyDirty`.

**The shore is worth it and dangerous.** A flood reaches 2–3 tiles, the bonus 3: a home by the water is in a flood's reach unless a wall stands. A flood is now announced a month ahead: in spring the roll decides *next* month's flood, and the alert says "🌊 The river is rising: a flood next month. {n} buildings in danger." with **Show me** (the first building in reach, the Embankment tool picked). The player walls the shore now ($50 a tile), or pays the repairs and loses the residents of every flooded home until then.

**Where a home would be happy.** While the House tool is held, every free lot next to a connected road is tinted by the happiness a house would have there today (green ≥ 75, light green ≥ 60, yellow ≥ `MOVE_IN_HAPPINESS`, red below), painted with the tool's grid in the ground layer; the tip says the figure and the two strongest parts ("71: By the water +8, Factory smoke −20"). The Factory ghost marks the houses its smoke would reach.

**The kinds of map** (`city.mapKind`; the start screen has a row "Map: Random · River · Lakes · Forest · Plain" with one line under it, remembered as `cityBuilder.map`):

| Kind | The map | What it asks |
|---|---|---|
| River | as today: a river on the far side, a lake, 31 % forest | the shore or the inland; a bridge for the sixth title |
| Lakes | no river; five lakes of 3–5 tiles across, one within 10 tiles of the highway's end | much shore: walls or parks |
| Forest | a narrow river, 55 % forest | every lot is a tree cut: keep groves between the streets |
| Plain | one pond, 6 % forest | no free happiness: parks and shops from the first street |

The highway always comes in from the left edge with a clear field at its end. "Random" takes the kind from the seed. Old saves are `river`.

**Bot.** Profiles `nature` (the homes' lots scored by the tint; walls where a home is in reach of a flood), `inland` (4 tiles from the water, trees ignored), `riverside` (as today, no walls). `--map river,lakes,forest,plain` adds the kind to the table.

**Bot targets for S3:** `nature` reaches Metropolis sooner than `inland` by 5–15 % and builds a third fewer parks; `riverside` without walls is 15 % later than `nature` on medium and hard; careful's month on the four kinds is within ±20 %, Plain the latest.

### 3.4 Titles with a project, and the residents' wishes (session S4)

**A title needs its residents and a project.**

| Title | Residents | Also needs | Opens |
|---|---|---|---|
| Village | 50 | — | Fire Station, Embankment, Big Park, School |
| Town | 250 | a School | Shopping Mall, Modern Factory, Helicopter Fire Station, Stadium, University |
| City | 1 000 | a Stadium **or** a University | Airport, Arena |
| Metropolis | 3 000 | an Airport **or** an Arena | International Airport |

The two projects of a title pull different ways: a Stadium makes a wide area happy (+15, 2 000 visitors) and takes 3 × 3 lots; a University takes no new land, gives 50 jobs and newcomers (+3); an Airport draws the most people (+8) but takes 4 × 8 and is loud; an Arena is the Stadium's upgrade (+22, 5 000 visitors, newcomers +6). `needs` lives in `data/milestones.js` as a list of building types (an upgraded one counts by its upgrade's name).

**On the screen.** The title chip opens the **Next title** card: "City" and two rows, each with ✔ or ✘ and its figure: "👥 640 / 1 000 residents", "A Stadium or a University" with **Stadium · $5 000** (picks the tool) and **University: upgrade a School · $4 000** (opens the nearest school's card). When the residents are there and the project is not, the chip pulses and a banner says once: "{name} has enough residents for a City. It needs a Stadium or a University." The milestone dialog ends with what the next title needs.

**Wishes.** From Village on the residents ask for one thing at a time (`sim/wishes.js`, `city.wish`). A new wish comes `WISH_EVERY` 8 months after the last one ended; the first that applies, starting after the kind asked last:

| Wish | Asked when | Text on the chip | Done when |
|---|---|---|---|
| park | 6+ houses whose park part is under half | "{n} houses have no park nearby." | at most 1 of them is left |
| shop | the same for a shop | "{n} houses have no shop nearby." | the same |
| school | 6+ level 2 houses with no school in reach | "{n} houses want a school." | at most 1 left |
| jobs | 10+ workers without a job | "{n} people have no work." | none |
| homes | 5+ people drove on, two months running | "{n} families found no home." | free homes for two months of newcomers |
| fire | 12+ buildings that can burn outside every station's cover, from Town on | "{n} buildings have no fire station." | at most 2 left |
| smoke | 4+ houses in factory smoke | "{n} houses live in factory smoke." | at most 1 left (a factory moved, or upgraded: the filter's reach is smaller) |

A wish done within `WISH_MONTHS` 12 pays `WISH_DRAW` +2 newcomers a month for 12 months (a line "Good news travels +2" on the People card; three at most add up) and a fifth of the price of the building it asked for. After 12 months it goes away with no penalty. It is a chip under the HUD ("💬 12 houses have no park nearby · +2 newcomers"), folded by a tap on its ✖ and brought back by the 💬 button (rule 15 of `docs/game-ui.md`); a tap on it centres the map on the houses and picks the tool.

**Old saves.** A title already held stays; the next one needs its project. `city.wish` is `null` on load.

**Bot.** Profiles `sport` (stadium, then arena), `science` (university, then airport), `noWishes`; careful answers the wishes.

**Bot targets for S4:** `sport` and `science` reach Metropolis within ±15 % of each other; `noWishes` 5–12 % later than careful; no profile waits more than 24 months at a title's residents for the money of its project (if one does: the project's price down, not the rule out); careful's money at Metropolis under $60k.

### 3.5 Fires that grow with the city (session S5)

(Built; what differs and the final numbers are in [plan 2](plan-2.md), "As built (S5)".)

**The rule.** Each month a fire starts with a chance of (buildings that can burn) / `fireBuildings` of the level (easy 900, medium 500, hard 300), at most 0.9; it replaces `fireMonths`. A village of 30 buildings on medium sees a fire every 17 months, a town of 150 three a year, a metropolis of 400 almost every month. Factories still catch fire three times as often. A fire jumps only to a building that **touches** the burning one (`FIRE_SPREAD_GAP` 1 → 0): a road, a park or an empty lot stops it; the chance of a jump rises (`FIRE_SPREAD_CHANCE` 0.15 → 0.25). In a station's cover a building is only damaged (repair: half its price); outside it burns down, and a row of touching houses can go one after another.

**The decision.** Cottages at the edge are cheap to lose (a new one is $100): no station. A block of level 3 houses is 40 residents and a year of growing each: a station ($1 000, $80 a month). One helicopter station covers what four stations do, for the upkeep of two and a half. Gaps in the rows are the free answer for a player short of money.

**On the screen.** The fire alert counts: "🔥 Fire! 2 burning — no fire station covers them" with **Show me**; after a burn-down the banner says how many burned this year. The Fire Station ghost already shows its cover; with it in hand the buildings outside every cover get a small flame mark.

**The levels after the plan.**

| | Easy | Medium | Hard |
|---|---|---|---|
| Starting money | $8 000 | $5 000 | $3 500 |
| Taxes | × 1.2 | × 1.0 | × 0.85 |
| Upkeep | × 0.8 | × 1.0 | × 1.2 |
| Newcomers from the highway | 4 | 2 | 1 |
| A fire a month per … buildings | 900 | 500 | 300 |
| A flood, on average | every 4 years | every 2 years | every year |
| Months in debt before bankruptcy | 6 | 4 | 3 |

**Old saves.** Nothing stored.

**Bot targets for S5:** `noFire` reaches Metropolis 10–20 % later than careful on medium and 20–35 % later on hard; `noRepair` at least 30 % later; careful's stations and repairs cost 5–10 % of its income; careful and slow never bankrupt in 15 cities a level; `reckless` bankrupt in 20–50 % of its cities on hard and under 10 % on easy. Final check of the three levels: careful's Metropolis month easy : medium : hard about 0.85 : 1 : 1.2.

### 3.6 After Metropolis (session S6)

- **Stars.** A city has up to five, shown on the title chip's card from Metropolis on and at the fireworks: **Fast** (Metropolis within `STAR_MONTHS` 150 / 180 / 220 on easy / medium / hard), **Happy** (average happiness ≥ 80), **Green** (120 forest tiles standing and a park for every 150 residents), **Safe** (nothing burned down or flooded in the last five years), **Rich** ($30 000 in hand at a tax of 9 % or less). Each row says its figure and what is missing ("Happy: 74 / 80"). Fast is fixed at Metropolis; the others can be won and lost while the city lives, and the record keeps the most stars the city ever had at once.
- **A sixth title, Capital:** 6 000 residents, an International Airport and three stars. On the River map it is meant to need the other bank, so that the bridge, the far shore and the forest there finally get used (a guess to check with the bot: today's city of 5 900 residents still fits on the highway's side; with crowded services it should not — else Capital is 8 000). Fame +14.
- **Records** (`cityBuilder.records.v2`): per level and kind of map, the fewest months to each title and the most stars; the start screen's table gets a row per kind of map played.
- The READMEs' screenshots and a `docs/showcase.gif` of the stages (`tools/showcase-slides.js`, made from `tools/stage-shots.js`' saved cities).

**Old saves.** A metropolis of an older version gets its stars counted from the day it is loaded (Fast: by its recorded month, under the new limit or not).

**Bot targets for S6:** careful wins 2–3 stars on medium, no profile wins five without aiming at them (a profile `stars` does, 20–30 % later than careful); `capital` (careful, then the far bank) reaches 6 000 in 1.6–2.2 × its Metropolis month on River.

## 4. The screens by the rules (session U1, beside S1)

Small things from finding 9 of the analysis, none of them a rule of the sim:

1. **First steps** in every new city (rule 14), a chip of three lines that tick themselves: "1 Draw a road from the highway", "2 Build houses along it", "3 Give them work: a shop, or a factory away from the houses". A tap on a line picks its tool. It goes when all three are done, or by its ✖.
2. **The toolbar** shows what the city has and, greyed with 🔒, what the *next* title opens; tools two titles away are not shown.
3. **A house nobody moves into** (happiness under `MOVE_IN_HAPPINESS`) carries a sign on the map, and its card opens with "Nobody wants to live here: {the strongest minus} {its figure}." The Factory ghost's tip says "Smoke would reach {n} houses" when it does.
4. **The budget card** opens with the tax slider and its effect for the value under the finger ("At 12 %: +$310 a month, −9 happiness"); last month's table below it.
5. **A house's card** shows residents, happiness and its parts first, the description last; it fits 390 px of height without scrolling.
6. **The upgrade block** is a now → after table (jobs, reach, happiness, upkeep) with the best changes marked.
7. **Tap targets ≥ 40 px:** the speed buttons (26–30 px now), the cards' ✖, the slider's thumb (16 px). No cut name in the toolbar in Russian and Swedish ("Пожарная…").

Checks: `tools/stage-shots.js` prints for every picture the smallest target and the cut texts: 40 px and none.

**As built (U1).** All seven points. What differs or was decided on the way:

- First steps: ticked by 3 road tiles, 4 houses with a road and one working shop or factory; the third line is two buttons, "Shop" and "Factory, away from the houses", so no choice is made for the player. The chip also goes at the first title.
- Toolbar: the next title's tools stand after the bulldozer (nothing locked before what is available); names wrap to two lines; a bar that does not fit scrolls with an arrow at its edge, tried with twice as many tools on 740 × 360 (the owner's answer to the plan). Groups are left to the design of the new buildings.
- The sign over a house nobody moves into is the ☹️ of the happiness overlay, whose red now starts at `MOVE_IN_HAPPINESS`, so a red face means one thing. The card adds the way out: Build a park, Build a shop or Lower the tax, by the strongest minus.
- Budget: "money every month" is the whole balance at that tax, not a difference; happiness is against the normal tax, as on a house's card. S1 adds the newcomers as one more line of `.taxEffect`.
- The upgrade table is written for "the next level" (`nextLevel()` in `ui/info.js`), so a building may later have more than one step; `serves` of S2 is one more line of `UPGRADE_ROWS`, its load a line under the card's name.
- Upgrade, repair: short of money, the card says how much is missing.
- The alerts stand on the left on a low screen, where they were under the open card.

## 5. Ideas left out, and why

| Idea | Why not |
|---|---|
| Traffic and jams | The cause is not visible on the map (which road, which trip?); a child cannot fix what it cannot see; pathfinding for every trip costs frames. |
| Power, water, pipes | A second and third network that are the road again: a chore, not a decision. |
| Zones instead of buildings | Placing a house and watching it grow is the charm of this game. |
| Distance to work | Any shop in reach satisfies it, so it decides nothing; making it decide needs local job markets, which no one line explains. |
| Land value as a number | Hidden arithmetic. Nature and uncrowded services are the same thing, visible. |
| Police and crime, hospitals | A third and fourth cover building that play like the fire station. |
| Wind-blown or spreading pollution | Invisible; the smoke's circle is clear as it is. |
| Loans | With tight money a loan is a trap for a child, and debt months already are the grace period. |
| Goods and trade (factories need shops need goods) | A production chain is another game. |
| Advisors, elections, random events (a meteor, a visit) | Text to skim, and noise: a decision made for the player. |
| A fourth house level | Three already carry "tall or wide"; a fourth needs new art and stretches the same rule. |
| New buildings (town hall, hospital, harbour) | Every project of this plan is a building the game already draws; new art is a plan of its own. |
| Several saved cities | Useful, not a decision; a later plan. |

## 6. The build plan

Sessions in order, each one what a single agent builds well in one go. The game is better and whole after each one; stopping after any of them leaves no half-built rule. Every session: reads `docs/super-mode-rules.md`; shows the bot's table before and after; adds the profiles its section names (one that takes each side, one that ignores the rule); keeps the dirty flags of `SPEC.md` › Performance (`tools/cache-check.js`); runs `tools/perf-check.js` when it touches `render/` or the per-frame path; writes its rule into `SPEC.md` and, where a player notices, the three READMEs; ends with `bash city-builder/tools/run-order.sh` and its own pictures (`tools/stage-shots.js` as the base).

| Session | What to build | Files | Checks (bot: medium, 5 seeds unless said) | Depends on | Can run beside |
|---|---|---|---|---|---|
| **S1 The city draws people** | § 3.1 whole: `cityDraw`, the flow shared out to the happiest homes, `GROW_AT` / `GROW_AFTER`, smoke −20 and move-in 25, a park needs no road, the money table, the airport at City, the People card, the HUD chips with figures, records v2; delete `tools/whatif/arrivals.js` | `sim/city.js`, `sim/state.js`, `constants.js`, `data/buildings.js`, `core/storage.js`, `ui/hud.js`, new `ui/people.js`, `ui/screens.js` (texts), `index.html`, `styles.css`, language tables, `tools/bot.js`, `tools/cache-check.js` | the targets of § 3.1; the first-street cases of the analysis (finding 5) all fill; an old save loads and goes on | — | U1 |
| **U1 The screens by the rules** | § 4, points 1–7 | `ui/toolbar.js`, `ui/budget.js`, `ui/info.js`, new `ui/steps.js`, `game.js` (the tip), `render/` (the sign), `index.html`, `styles.css`, language tables, `tools/stage-shots.js` | every picture of `stage-shots.js`: smallest target ≥ 40 px, no cut text, EN / RU / SV; perf-check before and after (the sign) | — | S1 (shared files only added to: `index.html`, `styles.css`, the language tables; `ui/hud.js` is S1's) |
| **S2 Crowded services** | § 3.2: `serves`, visitors, the shrunk effect in the effect maps, the service card with its load and the now → after upgrade table, the crowd sign, profiles `tall`, `wide`, `crowded`; the retune of upkeep and `serves` | `sim/city.js`, `data/buildings.js`, `constants.js`, `ui/info.js`, `render/` (sign), language tables, `tools/bot.js`, `tools/cache-check.js` | the targets of § 3.2; cache-check; perf-check (a month step in a metropolis not above 1.5 × today's) | S1, U1 | — |
| **S3 The map matters** | § 3.3: the two nature parts, the flood announced a month ahead, the tint under the House tool and the Factory ghost's marks, four kinds of map and their row on the start screen, profiles `nature`, `inland`, `--map` | `sim/mapgen.js`, `sim/city.js`, `sim/disasters.js`, `sim/state.js`, `render/render.js`, `render/scene.js`, `game.js`, `ui/screens.js`, `ui/hud.js`, `core/storage.js`, language tables, `tools/bot.js`, `tools/perf-city.js` | the targets of § 3.3; a picture of each kind of map (`stage-shots.js`); perf-check with the House tool held | S2 | S4 if S4 keeps out of `sim/city.js`' happiness and S3 out of the milestones (both only add to `ui/hud.js`) |
| **S4 Projects and wishes** | § 3.4: the unlock table, `needs` of a title, the Next title card, the wishes and their chip, profiles `sport`, `science`, `noWishes` | `data/milestones.js`, `data/buildings.js` (unlocks), `sim/city.js` (the milestone loop), new `sim/wishes.js`, new `ui/title.js`, `ui/hud.js`, `ui/screens.js`, `game.js`, `core/storage.js`, language tables, `tools/bot.js` | the targets of § 3.4; old save at each title loads and goes on; one window at a time (the wish chip, the cards, the milestone dialog) | S2 | S3 (see there) |
| **S5 Fires that grow** | § 3.5: `fireBuildings`, the jump only to a touching building, the alert's counts and the flame marks, the final table of the three levels, profiles checked on all levels | `sim/disasters.js`, `constants.js`, `ui/hud.js`, `render/`, `ui/screens.js` (level texts), language tables, `tools/bot.js` | the targets of § 3.5 on easy, medium and hard, 10 seeds (bankruptcies are counted) | S3, S4 | — |
| **S6 After Metropolis** | § 3.6: the stars and their card, Capital, records by kind of map on the start screen, the showcase GIF and the READMEs' pictures | `data/milestones.js`, `sim/city.js`, new `sim/stars.js`, `ui/title.js`, `ui/screens.js`, `core/storage.js`, `ui/fireworks.js`, new `tools/showcase-slides.js`, `docs/showcase.gif`, READMEs, language tables, `tools/bot.js` | the targets of § 3.6; a whole game by the bot to Capital on each kind of map | S5 | — |

**If the work stops early:** after S1 + U1 the game has its length, its money and a first street that cannot fail in silence — the three worst findings. S2 is the first that makes two cities different; S3 the first that makes two *maps* different.

## 7. Decisions for the owner

Each with the recommended answer; the sessions go on with it unless the owner says otherwise.

| # | Question | Recommended |
|---|---|---|
| D1 | How long is a game? | **Owner: about 60 real minutes for the fastest successful play**, the first title still within two minutes. (Was recommended: 30–45 minutes for a careful player.) |
| D2 | The old records (months under today's rules, 13 months to Metropolis is possible) | A new records table from S1 on; the old one is left in the browser and not shown. |
| D3 | Can a child go bankrupt once money is tight? | **Owner: mistakes must not be fatal, the player can always put things right.** (Was recommended: yes, as today, 6 / 4 / 3 months of warning.) The bot must show that a careful and a slow player never do; if S5's table says otherwise, Easy gets one rescue ("the region helps: back to $2 000, once"). |
| D4 | Must a park touch a road? Today it must, and says nothing when it does not. | No: a park works anywhere (a yard between houses is a nice find for a child, and one silent failure less). |
| D5 | Kinds of map | Four (River, Lakes, Forest, Plain), "Random" by default. |
| D6 | Titles need a project besides residents | Yes: Town a School; City a Stadium or a University; Metropolis an Airport or an Arena. |
| D7 | A sixth title after Metropolis | Yes: Capital, 6 000 residents, an International Airport and three stars. |
| D8 | The tax: a slider of 0–20 % or three buttons | The slider stays; the card shows what the value under the finger does. |
| D9 | New buildings | **Owner: new buildings and levels are welcome, enough to buy for the whole game, balanced.** (Was recommended: none.) |
