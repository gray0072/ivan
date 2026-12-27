# City Builder — plan 3 § 4: real choices and the last stretch (design)

> **Status:** designed and tried in the bot in session D3. Built whole: G2 (World Fair, Old Town Square, money box) and G3 (Central Station, two festivals, tax figures, card of upgrades); "As built" in § 10. The recommendations of § 11 are taken unless the owner says otherwise. It answers § 4 of [plan 3](plan-3.md); the faults it answers are in [analysis-2.md](analysis-2.md).

Every number here was played by the bot on the game with U2, by a file of rules and cases (`tools/whatif/plan3.js`) that went when they were built: the cases are profiles of `tools/bot.js` now. Medium, 5 cities a case, unless said. "Month" is the median month of the Capital; minutes count 3 s a build and 10 s a month at least. As in the plans before, a number is a **start value**: the session that builds a rule runs the bot again.

## 1. The design in half a page

- **The World Fair** opens at the Metropolis: grounds and six halls. Every hall shows one thing the city has and brings people for it. The player opens them in any order. The Capital asks for the City Hall and **three halls of the six**, no longer for all three landmarks, and for 15 000 residents.
- **Old Town Square** (Big City): the houses round it stay small, and people come to see them. It costs land that could hold towers.
- **Central Station** (Metropolis): its trains bring people for the empty jobs. The player switches them: people who move in, or people who come for the day and leave money.
- **Three kinds of festivals**: for newcomers, for money, for happiness. The new two belong to the University and the Arena, so each side of the pairs opens something the other does not.
- **The residents' money box**: residents enough and no project? Then the residents collect the money for it. A player who spends everything is no longer stuck as a Village.
- **"What can be upgraded now"**: one card, one row for each kind, the row that pays back first on top.
- **No new tax rule.** The best rate already depends on the city; the player is only not told.

| The careful city, medium | Before | After |
|---|---|---|
| Metropolis / Capital, month | 205 / 268 | 200 / 244 |
| Minutes to the Capital | 58 | 56 |
| Months from the Metropolis to the Capital | 62 | 43 |
| **The last 20 minutes:** builds | 297 | 357 |
| purchases of $5 000 or more, of how many kinds | 44 of 12 | 48 of 18 |
| … with two or more other big things on offer | 17 | 42 |
| big things on offer at a time | 2.1 | 5.7 |
| months without a build | 14 % | 7 % |
| Thinnest ten minutes, months without a build | 28 % | 23 % |
| Money in hand at Town / City / Big City / Metropolis / Capital, months of the balance | 3 / 2 / 3 / 4 / 7 | 3 / 2 / 3 / 4 / 2 |

## 2. The World Fair

**Why this one.** Three ideas were compared:

| Idea | For | Against |
|---|---|---|
| **World Fair**: halls that show what the city has | the six halls ask "what is my city?"; a factory city and an office city want different ones | needs six small pictures |
| Space port: tower, rocket, start | a child loves the rocket | the parts have one order and are the same in every city: a list, no choice |
| Government quarter: ministries round the City Hall | fits the name Capital | says nothing to a child; the parts are only numbers |

**The grounds** open at the Metropolis: one a city, **6 × 2 tiles**, $30 000, upkeep $500, 60 jobs, no newcomers by themselves. The size matters: with 4 × 6 and 4 × 4 some full cities never found a place, because a street stands on every third row. 6 × 2 fits between two streets, and in the last runs every city that could pay for the fair found a place.

**The halls.** Any order. Each next one is dearer, whatever it is: **$30 000, 50 000, 70 000, 100 000, 140 000, 190 000**; upkeep $400 each. A hall can be opened when it would bring at least **5** newcomers a month; it brings **20** at most, and its number follows the city afterwards.

| Hall | One newcomer a month for | Careful city, when opened | Who has much of it | Look (1 × 2 tiles in the grounds) |
|---|---|---|---|---|
| Machines | 6 units of the factories' goods | +17 | factories, a port | a long hall of glass and iron, a turning cogwheel over the door |
| Ideas | 120 filled desks in offices | too few | offices (+20) | a white dome with a telescope |
| Guests | 15 guests in the hotels | +12 | sights and hotels | a round tent with the flags of many countries |
| Towers | 4 residential towers | +17 | a tall city (+19) | a slim glass tower with a lift that goes up and down |
| Shores | 120 residents over the water | +17 | a wide city (+20) | a hall like a ship, with a blue sail |
| Gardens | every City Garden: 2 | +15 | a green, tall city (+19) | a glasshouse with palms |

The grounds alone: paving, a round fountain in the middle, a gate with a flag, six marked places. A hall that is not open yet is a low fence round a lawn.

**What different cities open** (first three, 5 cities each): careful machines, gardens, then guests or towers; tall gardens, towers, machines; offices ideas, gardens, shores; wide machines, gardens, guests or shores. Machines and gardens are the usual ones; if G2 wants more difference, raise the 6 of the machines.

**The Capital** asks for: **15 000 residents**, the City Hall, the World Fair with three halls. The landmarks stay as they are: they still draw people and the first one is still the Big City's project.

**When no place is left** the title's card must not only say "No free lot". It shows the 6 × 2 place where the fewest people live, with "7 homes would have to go". The bot does exactly this; one of the five full one-bank cities needed it.

## 3. The two new tools

### 3.1 Old Town Square (Big City, 1 × 1, $15 000, upkeep $200, 5 jobs, one a city)

- Houses within **4 tiles** stay at level 1 or 2 from then on. What is an apartment block or a tower already stays one.
- **One newcomer a month for every 3 small lived-in houses** round it, 12 at most (36 houses).
- Its ghost marks the houses it would hold back and says the number: "+7 newcomers; 21 houses stay small".
- Look: a cobbled square with a clock tower, a well and two market stalls under striped awnings.
- **The decision:** where may the city stay low? Land at the edge is cheap for it, land by a hospital is dear.

### 3.2 Central Station (Metropolis, 4 × 2, $30 000, upkeep $800, 40 jobs, one a city)

Two buttons on its card, to be changed at any time, free:

- **They move in:** one newcomer a month for every 80 free jobs, 35 at most.
- **They come for the day:** $3 a month for every free job, for 3 000 jobs at most ($9 000).

Look: a long hall of red brick with a glass roof and a clock; a short train at the platform: suitcases on it for "move in", people with briefcases for "the day". The rails are only a few tiles of picture; the station needs a road and no track.

**The decision:** people or money, and it changes with the city: money when the homes are full or the next project is far away.

### 3.3 What was tried or thought of and left out

| Idea | Why it is out |
|---|---|
| **Tram line** ("homes by the line have every service near") | tried: the best line anywhere in three kinds of cities brought 0 to 0.6 newcomers a month. Services stand everywhere by then; no line ever paid its upkeep |
| **Nature park** (5 × 5 with trees) | tried: 0 % in the careful and in the tall city |
| Station that only brings newcomers for free jobs | tried first: +1 %, the same in every city. The switch made it a decision |
| Wind park or power plant | not tried: it only earns money, and money hardly buys time; a second network was refused in plan 2 |
| City loan | the money box does its good half without debt |
| Ferry, pedestrian street, circus that moves on | the same decision as the bridge; only a number; a chore |
| Buying towers, a quarter with three kinds of old houses | refused in H1; too big for two sessions |

## 4. The festivals and the pairs

| Festival | Where | Price for a resident (at least) | Four months of |
|---|---|---|---|
| Street Fair, Concert, City Day | as today | as today | newcomers: +8, +16, +25 |
| **Inventors' Show** (new) | a University | $0.50 ($500) | **money**: $0.60 a month for every resident |
| **The Games** (new) | an Arena | $2 ($10 000) | **happiness**: +12 for every home, and +8 newcomers |

| Building | What it opens that the other side does not |
|---|---|
| Stadium | the Concert; later the Arena with the Games |
| University | the Inventors' Show; offices need one near |
| Arena | the Games |
| Airport | counts as a sight, so every hotel gets more guests; later the International Airport |

- Looks: the Show puts a tent with a small balloon and a sparking coil beside the University; the Games a row of flags and a running track of light round the Arena.
- **The bot still builds both sides of each pair early** (Stadium month 49, University 62, before the City at 64; Arena 97, Airport 182, before the Metropolis at 200). So, as D18 says, **the card stops saying "one of these"**. New words: "One is enough for the title. Each opens something of its own."

## 5. The tax

No new rule. 6 points of happiness a percent (plan 2) already make the rate a question of the city:

| Tax | Careful | Offices | Tall |
|---|---|---|---|
| 5 % | 330 | – | – |
| 7 % | 268 | 316 | 298 |
| 8 % | 251 | – | – |
| 9 % (default) | 244 | 274 | 277 |
| 10 % | **239** | – | – |
| 12 % | 249 | **261** | **266** |
| 14 % | 301 (4 of 5) | – | – |

To build: the budget card shows, beside the tax, what one percent more or less does to **money and newcomers**, from `whatIf`. The People card's line for happiness names the tax when it is over 9 %.

## 6. "What can be upgraded now"

From the City on, a button on the Next title card.

- **One row for each kind and level**, for the building of it that is fullest: "Shopping Mall (one of 7)". A tap shows that building with its upgrade button.
- **Figures of a row**, only those that are not 0, from the month's own formulas (`whatIf`): newcomers a month, $ a month, jobs, homes happier, homes that may become towers; and the price.
- **The order:** months until it has paid for itself, a newcomer a month counted as $400: `price / (newcomers × 400 + $ a month + towers × 8)`. A row that brings nothing is left out. What cannot be paid yet stands in its place, grey, with the months to save.
- The fair is not in the list: it has its own card.

A year after the City title a careful city sees:

| Row | Price | Brings |
|---|---|---|
| Big Park (one of 7) | $500 | +1 newcomer, −$25 a month, 38 homes happier |
| Shopping Mall (one of 7) | $1 200 | +1 newcomer, −$50, 22 jobs, 47 homes happier |
| Arena | $20 000 | +5 newcomers, −$300, 30 jobs, 77 homes happier |
| City Garden (one of 3) | $5 000 | +1 newcomer, −$80, 76 homes happier |
| University (one of 3) | $4 000 | +1 newcomer, −$300, 30 jobs, 81 homes happier |
| Hospital (one of 2) | $20 000 | +1 newcomer, −$300, 45 jobs, 79 homes happier, 46 homes may be towers |

A bot that spends its spare money on the first row is as fast as one that buys by its own rules (246 against 244) and as one that buys no extra level (246), with more big purchases in the last 20 minutes (61 against 48). So the order does no harm, and that is all the bot proves: the use of the card is that the player finds the building.

## 7. The residents' money box

**The wall.** `greedy` spends every dollar on homes. It has the 300 residents of a Town early, but never $1 500 at once for the school, and stands as a Village for 15 years.

**The rule.** The city has the residents of the next title and only its project is missing: every resident puts **$0.50 a month** into a box.

- The box pays only for a project of the next title. It is never the city's money and never pays a debt.
- It holds at most what the project still costs (of a choice: the cheapest; of the Capital's list: all that is left).
- The goal line shows it: "🐷 The residents collect: $450 of $1 500". When the box and the city's money are enough, the line is the usual "The money is there: tap to build".
- When the title is won, the box is empty. Undo in the month puts the money back into it.

| Month of Town / City / Big City | Before | With the box | … and a player who taps the chip of a stall (U2) |
|---|---|---|---|
| `greedy` medium | 181 / 352 / 345 (2 of 5) | **44** / 227 / 344 | **43** / 155 / 255, Metropolis 361 |
| `greedy` hard | 312 / – / – | **54** / 236 (2 of 5) / – | 47 / 302 (4 of 5) / – |
| `reckless` medium | 285 / 382 (1 of 5) / – | **46** / 220 / 333 | 46 / 208 / 309 |
| `reckless` hard | never | **57** / – / – | 57 / – / – |

(400 months, 5 cities; a median is over the cities that got there.)

- **Careful does not move:** 0 % on easy, medium and hard. It never waits for a project.
- **Nobody gains by not saving.** A careful player who never pays for a project himself: +5 % on medium, +8 % easy, +12 % hard. One who looks at a project only when the residents are there: +8 %, +7 %, +12 %.
- **No waiting time before it starts.** Months of delay were planned, but not needed: careful is not faster without them.
- **What it does not solve.** After the Town such a player meets a second wall that is not money: 2 000 to 3 000 free places in homes, too little work, 2 to 4 newcomers a month. Building the work the stall's chip asks for helps much on medium and little on hard. Advice for G2: let the chip also speak when the free places are more than two years of newcomers: "Your homes stand empty: build work, not homes."

## 8. Does every choice matter? The bot's table

Medium, 5 cities. M→C: months from the Metropolis to the Capital, where most of these choices act.

| Case | Metropolis | Capital | M→C | Minutes | Against `all` |
|---|---|---|---|---|---|
| **all** (careful with everything) | 200 | 244 | 43 | 56 | |
| only what the Capital asks for | 208 | 258 | 51 | 57 | +6 % |
| no fair, and the Capital does not ask for it | 200 | 252 | 51 | 58 | +3 % |
| the fair after everything else | 200 | 242 | 42 | 55 | −1 % |
| the worst halls first | 200 | 246 | 46 | 57 | +1 % |
| no Old Town | 208 | 252 | 44 | 56 | +3 % |
| no Central Station | 200 | 247 | 47 | 58 | +1 % |
| trains: always move in / always for the day | 200 | 244 / 247 | 43 / 47 | 56 / 57 | 0 / +1 % |
| festivals: only newcomers / only money / only happiness | 200 / 207 / 206 | 245 / 242 / 248 | 43 / 36 / 43 | 57 / 54 / 58 | 0 / −1 / +2 % |
| `sport`: Stadium and Arena only | 205 | 245 | 40 | 57 | 0 % |
| `science`: University and Airport only | 221 | 269 | 49 | 60 | +10 % |

**The same choice in another city:**

| Choice | Careful | Offices | Tall | 14 % tax |
|---|---|---|---|---|
| Trains: move in / for the day | **244** / 247 | 284 / **276** (switching: 274) | 278 / 277 | – |
| Festivals: newcomers / money | 245 / 242 | 287 / **277** (mixed: 274) | 274 / 268 | – |
| Festivals: newcomers / happiness | 245 / 248 | – | – | 310 / **262** |
| Old Town: with / without | **244** / 252 | – | 277 / 279 | – |

**The ways to live**, before and after:

| | careful | wide | tourism | industry | tall | offices | 14 % tax | one bank |
|---|---|---|---|---|---|---|---|---|
| Before | 268 | 268 | 277 | 284 | 296 | 306 | 283 | 297 (4 of 5) |
| After | 244 | 243 | 250 | 260 | 277 | 274 | 301 (4 of 5) | 254 (4 of 5) |
| Last 20 minutes, months without a build, before → after | 14 → 7 % | 7 → 1 % | 15 → 8 % | 17 → 12 % | 32 → 20 % | 21 → 9 % | 27 → 39 % | 36 → 20 % |

**Levels and maps:** `all` on easy / medium / hard: **203 / 244 / 301** months, 0.83 : 1 : 1.23 (50, 56, 65 minutes); before 229 / 268 / 337. Maps (3 cities each), river / lakes / forest / plain: 249 / 239 / 239 / 239; before 269 / 262 / 261 / 262.

### The targets of plan 3

| Target | Result |
|---|---|
| Careful at the Capital after 57–63 minutes | **56: one minute short** (before: 58 by the same count). With 15 500 residents 57, but then two of five 14 % tax cities run out of land |
| No ten minutes with more than 30 % idle months | careful 23 %, offices 30 %. **Not met by the tall city: 36 %** (before 42 %) |
| Money under 8 months of the balance at every title | met on medium and hard (4 at most). Easy: 14 months at the Metropolis (before 19), 2 at the Capital (before 26) |
| `sport` and `science` 3–10 % behind a city with both | `science` +10 %. **`sport` 0 %: not met** |
| Sides of a choice within 10 % | met: the widest is the science side, +10 %. The ways to live: offices +12 %, tall +14 % at a 9 % tax; at their own best tax +7 and +9 % |
| 14 % tax not better than careful | met: +23 % (before +6 %) |
| easy : medium : hard about 0.85 : 1 : 1.25 | met |
| `greedy` a Town by month 60, careful within 2 % | met: 44, 0 % |

**Weak spots, said plainly.** The order of the halls is worth 2 months in a careful city, the station 3 months. For a player that is a small gain; they stay because they give something to decide on, and the station pays more in an office city (8 months between its two trains). The Old Town is the strongest of the three (8 months in a careful city, 2 in a tall one).

## 9. What the city says

One sentence for each rule. G2 and G3 put them into `data/lang-ru.js` and `data/lang-sv.js`.

| Rule | The sentence |
|---|---|
| World Fair | Every hall shows what your city has: the more you have, the more people come. |
| Its prices | Every next hall is dearer. Open the best one first! |
| Capital | The Capital has a dome and a World Fair with three halls. |
| Old Town Square | Houses round the square stay small, and people come to see them. |
| Central Station | Trains bring people for your empty jobs: do they move in, or come for the day and pay? |
| Inventors' Show | The inventors' show brings money. |
| The Games | The games make everybody happy. |
| The pairs | One is enough for the title. Each opens something of its own. |
| Tax | One percent more: more money, fewer newcomers. |
| Upgrades | The best bargain stands on top. |
| Money box | You have the people but not the money? The residents collect it for you. |

## 10. The order of building

Keep out of the what-if's way: `tools/whatif/plan3.js` wraps `cityDraw`, `moneyAt` and others by name. G2 takes its rules out of the file when they are in the game, G3 deletes the file. The festival is already called `fair` in the code, so the building's type is `worldFair`.

| | **G2 — the last stretch** | **G3 — real choices** |
|---|---|---|
| Builds | World Fair and its halls, the Capital's new list and 15 000, "the place where the fewest people live", Old Town Square, the money box | Central Station, the two festivals, the words of the pairs, the tax's figures, the card of upgrades |
| Rules | `data/buildings.js`, `data/milestones.js`, `constants.js`, `sim/titles.js` (box, place), new `sim/fair.js` (halls), `sim/city.js` (draw, growth near the square), `sim/build.js` (paying from the box, undo) | `data/buildings.js`, `data/festivals.js`, `sim/festival.js`, `sim/economy.js`, `sim/city.js`, new `sim/upgrades.js` |
| Screens | `ui/title.js`, `ui/info.js` (the fair's card: six buttons with today's number), `ui/steps.js` (box), `ui/toolbar.js` | `ui/info.js` (trains), `ui/festivals.js`, `ui/budget.js`, `ui/people.js`, `ui/title.js` and new `ui/upgrades.js` |
| Pictures | grounds, six halls, square | station with two trains, two festival looks |
| New checks | `fair-check.js`: every order of halls, least and most, closed / burnt / moved / undone; a full bank finds a place; the box never pays anything else and never grows over the price; an old save; `map-check.js` and `festival-check.js` still count with 14 500 residents | `station-check.js`: both trains, limits, closed; `festival-check.js` for five kinds; the upgrade list's figures equal what the next month brings |
| Bot | `careful` learns the fair and the square; profiles `noFair`, `noOldTown`, `lazy`; `greedy` in the table | profiles `trainsDay`, `noStation`, `festMoney`, `festHappy`; `sport` and `science` never build the other side |
| Targets (medium, 5 cities) | Capital 235–260; `greedy` Town ≤ 60; careful with and without the box ≤ 2 % apart; `noOldTown` later by 2–5 %; money ≤ 8 months at every title | Capital 235–260, 55–63 minutes; every side within 10 %; 14 % tax not faster; easy : medium : hard 0.85 : 1 : 1.25 |

G3 needs G2 (same files). Both: `bash city-builder/tools/run-order.sh`, `tools/perf-check.js`, pictures of a phone and a desktop.

**Too much for one session?** Out first: from G2 the Old Town, from G3 the upgrade card. Each stands alone.

### Old saves

- New fields, all missing in an old save: `b.halls` (list), `city.box` (0), `city.trains` ('live'). No number of the save version has to change if missing means the default.
- **A Capital stays a Capital.** A title once won is never taken back.
- **A Metropolis** gets the new list: City Hall and three halls ($180 000 with the grounds) in place of the landmarks it may have. Landmarks it has keep working. If it has 15 000 residents already, the box adds $7 500 a month to the city's own balance of about $20 000: the whole list ($330 000) takes a year.
- A Village or Town that stands still for want of the project gets the box from the first month after loading.
- No house changes: a square is only in the city when the player builds it.

### The drawing speed

- **The fair is eight pictures, not one.** Six halls open or not are 64 looks of a 6 × 2 building; as one picture each they would fill the image cache. Draw the grounds once and every hall as its own small picture (two states). A hall that opens then paints 1 × 2 tiles again.
- What moves (cogwheel, lift, sail, train) belongs to the live layer, small, and only on the screen. Try it without movement first.
- The halls' numbers are counted once in `recount`, not in every frame. "Over the water" needs a map of the bank with the highway: the water never changes, so make it once for a city.
- The box is counted at the month's end only. The card of upgrades asks `whatIf` once a row (a full count of the city each time, 5 to 15 rows): make the list when the card opens and at a month's end, never in a frame.
- `perfCity('capital')` gets the fair with six halls, the square and the station. Its digest changes. The targets of `perf-check.js` stay.

**As built (session A3): the pictures.** All of them are in `render/sprites-fair.js`; the game does not load the file yet. G2 and G3 wire it:

- **Load it** in `index.html` after `render/sprites-city.js` and before `render/scene.js` (it adds its heights to `SPRITE_HEIGHT`), and end `drawBuildingSprite` with `default: drawFairSprite(c, type)`.
- **The fair is seven pictures at a time:** `drawFairGrounds(c)` (6 × 2), then for k = 0 … 5 `drawFairPlace(c, FAIR_PLACES[k], open)` (1 × 2, its corner at (k, 0)), in this order. The places are fixed: towers, machines, ideas, guests, gardens, shores. A closed place is a fenced lawn with a board that shows the hall's sign, so there are 13 small looks. Ruins and a closed fair need no halls over them.
- **Different from § 2:** a hall stands on the back 1.2 of its 2 tiles; the front is one promenade with the fountain. The gate is at its left end, because in the middle it would hide a hall.
- **What can move** takes the time: `FAIR_MOVES` (cogwheel, lift, sail), `drawFairFountain`, `drawStationTrain`. Make the picture with `still` (the station: `withTrain`) = false and draw them live.
- **The station** has a stone tunnel at each end, so nobody asks where the rails go. The train for "move in" is a green steam train with suitcases on its roof, the one for "the day" is blue, with people with briefcases on the platform.
- **The festivals:** `FairFestival.ground` and `.sky` take what `FestivalLook`'s own take; the looks are `show` and `games`, and both stay inside `FestivalLook.boxOf`.

**As built (session G2): the World Fair, the Old Town Square, the money box, the place on a full map.** All start values of §§ 2, 3.1 and 7 held; none was changed.

| Medium, 5 cities | Before | After | Target |
|---|---|---|---|
| `careful`, Capital | 268 | **247** (easy 205, hard 309) | 235–260 |
| … without the box | | 247 (easy 205, hard 314) | ≤ 2 % apart |
| … money in hand at the titles from Town on, months | 2 to 7 | 2 to 3 | ≤ 8 |
| `hallsWorst` / `noOldTown` / `lazy` | | 250 / 255 (+3 %) / 259 | square +2–5 % |
| `noFair` (a Capital that asks for none) | | 264 | |
| `tall` / `across` / `offices` / `highTax` | 296 / 268 / 306 / 283 | 272 / 246 / 288 / 298 | |
| `greedy`, Town | 181 | **41** (hard 312 → 52) | ≤ 60 |
| `reckless`, Town | 285 | 43 | |

- **A hall** is not a level that is bought with Upgrade: `openHall` and `undoHall` in `sim/fair.js`. Its levels only carry the price and the upkeep, `b.halls` the choice.
- **The box** collects only as long as it and the city's own money together do not pay for what is missing, so a city that saves does not see it. For a list (the Capital) it may hold the price of all that is left; for a choice the cheapest. A sale or an undo gives its part back to the box, so it cannot be turned into money.
- **A place on a full map** is found for every project, not only for the fair. Undo in the same month puts the homes back with their people.
- **The card** marks the best hall and picks none. On a phone held flat it takes the width of the screen, with the button and the deeds beside the halls.
- **The stall's chip** also says "Your homes stand empty: build work, not homes" (`STALL_EMPTY`).
- **The records** begin again (`RULES_VERSION` 9, `records.v9`): the Capital asks for other things, so its months cannot be compared. The old ones stay in the browser. An older city goes on with its titles and its stars, but sets no records.
- **What-if:** G2's rules and cases are out of `tools/whatif/plan3.js`; `all` is the game with G3's part. The cases became profiles of `tools/bot.js`: `noFair`, `hallsWorst`, `noOldTown`, `lazy`.
- **Not done:** the cogwheel, the lift, the sail and the fountain stand still. The figures of a frame are near their limit already.
- **For the owner to know:** a city with a 14 % tax is the Capital later than before (298 against 283) and has more money than it can use; G3's tax figures and station are the answer planned for it.

**As built (session G3): the Central Station, two festivals, the pairs, one percent of tax, "What can be upgraded now".** The start values of §§ 3 to 6 held. One number of the game changed: **a University draws 6 newcomers, not 3**.

| Medium, 5 cities: month of the Capital | Before | After | Target |
|---|---|---|---|
| `careful` (easy, hard) | 247 (205, 309) | **237** (199, 303), 55 minutes | 235–260, 55–63 minutes |
| `stars` (easy, hard) | 251 (209, 315) | 239 (200, 309) | |
| `sport` / `science`: only one side of each pair | 247 / 245 | **250 (+5 %) / 252 (+6 %)** | 3–10 % behind |
| `offices` / `tall` / `across` | 288 / 272 / 246 | 265 (+12 %) / 265 (+12 %) / 231 | within 10 % |
| `highTax`, 14 % for ever | 298 | 308 (4 of 5) | not faster |
| `taxCard`, begins at 14 % and follows the card | | **246 (+4 %)** | |
| `noStation` / `trainsHome` / `trainsDay` | | 241 / 237 / 240 | |
| `festPeople` / `festMoney` / `festHappy` | | 236 / 238 / 242 | |
| `card` buys by the list, `noCard` never looks at it | | 235 / 234 | |
| `greedy` / `reckless`, Metropolis | – / 443 | 423 (3 of 5) / 419 (4 of 5) | |

easy : medium : hard is 0.84 : 1 : 1.28.

- **The University.** § 12 says the weak point: `sport`, which never builds one, was as fast as a city with both sides, because an airport and a stadium did all a university did. With 6 newcomers it is worth its price in every city. In ten cities each: `careful` 246 → 238, `sport` stays at 252, `science` 268 → 254, `offices` 282 → 265. The Inventors' Show at $0.80 a resident was tried in its place and did less.
- **Not met:** `tall` and `offices` are 12 % behind at a 9 % tax. At 12 %, their own best, they were within 9 % (§ 8). It is what it was before.
- **The last 20 minutes** of `careful`: 48 purchases of $5 000 or more, of 18 kinds (before 46 of 15); 10 % of the months without a build, never more than two of them in a row. In a whole game there are at most three months in a row with nothing sensible on offer.
- **The trains** differ from the plan in one thing: the choice is kept when the station is sold. The moving train is in: it is an image of its own (nothing is painted again when it moves), and no target of the frames is missed with it.
- **The tax.** A slider asks for the figures while it moves, and `whatIf` counts the whole city each time, so the card asks `taxStep`, the same sum for a tenth of the time; `station-check.js` holds the two together. Over 9 % the card also says when the next title waits for people and not for money, and how many full homes the tax keeps from growing. The People card names the tax, with a button to the budget.
- **The list of upgrades** has at most eight rows, six on a low screen, so that nothing scrolls; without the "one of 7" of § 6, which said nothing a player needs. It is made one row at a time, when the card opens and when a month ends.
- **The pairs:** the line "One is enough for the title. Each opens something of its own." and what each opens, in the words of its button.
- **The slow frame** of a tool in the hand at a month's end is repaired (SPEC.md, Performance).
- **The records stay** (`records.v9`, some hours old): the median moves by 4 % and what a title asks for is the same.
- **What-if:** `tools/whatif/plan3.js` is deleted. Its cases are profiles of `tools/bot.js`: `noStation`, `trainsHome`, `trainsDay`, `festPeople`, `festMoney`, `festHappy`, `card`, `noCard`, `taxCard`, `tax7` to `tax12`, `offHome`, `offDay`; `sport` and `science` never build the other side.
- **Not proven:** which train to choose hardly matters to the bot (3 months); it is a choice about what the player wants to see, and in a city of offices too the two are alike.

## 11. Decisions for the owner

| # | Question | Recommendation |
|---|---|---|
| D20 | Does the Capital still ask for all three landmarks? | **No.** The fair takes their place. With both, in an earlier tuning, the poorest city (offices) was the Capital 29 % later than the careful one; without them 10 %. |
| D21 | 14 500, 15 000 or 15 500 residents for the Capital? | **15 000.** 15 500 is one minute more, and a city that is full and not happy enough for towers gets there less often (14 % tax: 3 of 5 in place of 4). |
| D22 | May the residents' money be a gift? | **Yes.** It comes only to a city that waits, and nobody is faster by waiting for it. |
| D23 | "One of these" on the title's card? | **Change the words** (§ 4). Forbidding the second building would be a mistake that cannot be undone. |
| D24 | Can the player turn the trains at any time, free? | **Yes.** A price or a wait makes a child afraid to try. |
| D25 | A new tax rule ("over 11 % people stay away")? | **No.** The figures on the card are enough; the bot is slower at 14 % by itself. |

## 12. What is not proven

- **No child and no phone.** The bot buys by formulas; whether six halls are clear at a glance is for G2's pictures.
- **Minutes** are builds × 3 s. Reading the new cards is not counted, so a real player is slower than 56 minutes.
- **`sport` is as fast as a city with both sides.** The University brings a careful city nothing it misses. Its real use is in an office city.
- **The one-bank city:** one of five still never becomes a Capital, as in today's game: 11 400 residents, and it never crosses the river. A 14 % tax does the same once in five; it did not before. The bot never lowers the tax; a player can.
- **A greedy player on hard** is a Town in month 54, but three of five stay one for the rest of 400 months (§ 7).
- **The upgrade card's order** is not better than other orders, only not worse.
- **5 cities a case** (3 for the maps): a difference of 1–2 % is noise.
