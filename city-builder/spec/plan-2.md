# City Builder — plan 2: enough to buy, an hour of play, no dead end

> **Status:** written in session D2 as the answer to [the owner's notes 1](../docs/owner-notes-1.md). Built: A1 (the looks of § 3.3, drawn), R1, S2, T1, P2 (a city of 12 000 on a phone), E1, W1, S3, H1, R2, F1, S5 and S6: every session of this plan is built. It stands on the game as sessions S1 and U1 left it ([plan 1](plan-1.md), "As built") and replaces the sessions S2–S6 of plan 1 with the table of § 9. Its numbers were tried in the bot (a prototype, § 8); what the bot could not try is marked **not proven**.

Read [analysis.md](analysis.md) and [plan-1.md](plan-1.md) first. As there, every number is a **start value**: the session that builds a rule tunes it with the bot until the **bot targets** of its row in § 9 hold, and writes the final numbers into `SPEC.md`.

## 1. What changes, in one page

After S1 the game is 24–31 real minutes long, a careful city has everything it can buy by the City title, and $40 000–294 000 lie unused at Metropolis. The owner asks for three things: enough to buy during the whole game (N1), about an hour in the fastest successful play (N2), and no mistake that ends the game (N3). The plan:

- **Seven titles in place of five**: Hamlet, Village (50), Town (300), City (1 500), **Big City (4 000)**, Metropolis (8 000) and, as the end of the game, **Capital (12 000)**. Every title from Town on asks for a project the player chooses, and the last one asks for the City Hall and all three landmarks.
- **Nine new buildings and one new tool**, each because a decision was missing (§ 2): a **Town Hall** that grows with the city, a **Clinic** that becomes a **Hospital**, an **Office**, a **Harbour**, a **Hotel**, and three landmarks of which a Big City needs one: an **Amusement Park**, a **Zoo**, a **TV Tower**. With session S3 a **Beach** and the tool **Plant trees**.
- **More levels**: a fourth house level, the **Tower** (100 residents, only in a hospital's reach); a third level for the shop (**Department Store**), the park (**City Garden**), the factory (**High-Tech Plant**, no smoke) and the office (**Skyscraper**); a third level of the hall (**City Hall**).
- **Three ways to live**, where today there is one: factories with a harbour that sells what they make; offices round a university, which take a quarter of the land; sights with hotels that earn from them. They can be mixed, and the bot's three pure cities end within a few per cent of each other.
- **Land becomes the last question.** The highway's bank holds about 8 700 residents in houses of three levels when every service is at its best level. The Capital's 12 000 need towers on one bank or the bridge and a second town over the river, and "tall or wide" is asked to the last minute: the bot reaches the Capital both ways.
- **No game over.** Debt ends with a rescue by the region, not with the end of the city. A building can be **closed** (no upkeep, no effect) and opened again, **moved** for a fifth of its price, sold for half, or taken back for the whole price in the month it was built. Flooded and burnt homes keep their residents when they are repaired or rebuilt in time; a burnt quarter is rebuilt as it was with one tap. Every trouble opens **one card** that says what is wrong, what happens if nothing is done, and up to three ways out with their figures.
- **Length, measured by the bot at 3 s a build:** the first title after about a minute, Metropolis after 44–49 minutes, the Capital after 57–61 minutes in the fastest play; a player who needs 5 s for a build is at Metropolis after an hour. The longest stretch with nothing to build or buy is 5 months (50 s). The last ten minutes are the thinnest (§ 4.2).

It is still a small game: one resource (money), one network (the road), and every new building is one line on a card.

**The honest limits, up front:** the hour is at the last title, not at Metropolis; the last ten minutes of a city of towers on one bank are thin; the harbour and the hotels bring money that the bot does not turn into time; the shore, the kinds of map and every screen are not tried (§ 8).

## 2. The decisions that were missing, and what asks them

Plan 1 gave the game six decisions (what to raise next, growth or reserve, tall or wide, where the homes go, which project, protect or rebuild). The bot's cities after S1 show what is still not decided by anybody: the money has one source, the work has one kind, the end of the game has no goal, the centre cannot grow past the third level, and nothing is ever given up. Each new thing went in only with the answers plan 1 § 2 asks for.

| Decision | What asks it | Good answers, and when | Seen as | Bot profile that ignores it → what it loses (§ 8) |
|---|---|---|---|---|
| **What does my city live on?** | Harbour, Office, Hotel | Factories + a harbour: cheap, most money, takes land and smokes. Offices by a university: a quarter of the land, no smoke, dear upkeep. Sights + hotels: the landmarks pay twice. | Budget card rows "Harbour +$2 400", "Hotels +$640"; a hotel's card "Rooms 4 / 5 full" | `noEarn` (taxes only) → the same month at Metropolis with 40 % less money a month ($7 700 against $13 000). **Not proven that the money buys time:** E1's target asks for it. `industry`, `offices`, `tourism` reach Metropolis within 4 % of each other and the Capital within 7 % |
| **What is my city known for?** | Amusement Park, Zoo, TV Tower: a Big City needs one | The park brings the most people (+6 a month); the zoo makes the widest area happy (+10, good under towers); the tower helps every house a little (+3) and takes one lot (a full bank) | The Next title card: three rows with a button each | `oneSight` (the other two only when the Capital asks) → nothing at Metropolis (+0 %): the second and third are for the Capital. Which one first was **not** tried apart from the three economies |
| **Where is my centre?** | Clinic → Hospital, and the Tower level it allows | A hospital in the old centre (homes there are level 3 already) and a city of towers on one bank; no hospital, a bridge and a second town of three levels (the same title 10 % later, with twice the streets); both | The hospital's reach drawn as today's reach rings; a level 3 house's card "A tower needs a hospital nearby" | `noTowers` on one bank → Metropolis 6 % sooner (no hospital to pay), then full at 8 700: no Capital. `stageT1` (no towers, both banks) → the Capital in 66 minutes against 57–61. `thrifty` (no towers, no levels) → Metropolis 27 % later, no Capital |
| **New land or one more level?** | Department Store, City Garden, High-Tech Plant, Office Tower, Skyscraper | A level: money, no land, keeps the street as it is. One more building: cheap, a lot, a road. The bridge: land for half a city, $50 a tile and a second set of services | The now → after table of U1 on every card | `builder` (new factories while there is room) is full at about 11 000 on its bank and is a Capital in 1 city of 3; `industry` (levels first) in 3 of 3 on the same bank |
| **Is it worth its upkeep now?** | Close and open again (N3) | Close a stadium for a hard year; sell what will never be needed; keep it and raise the tax | "Closed" sign on the building; the way-out card's rows | `brokeWait` (does nothing in debt) → rescued by the region, a year of fewer newcomers; `broke` (closes what it cannot keep) → out of debt in 3 months, no rescue |
| **What do I save for next?** | The hall's levels, the dear last levels, the Capital's list | The next title's project first (the title brings newcomers); a level that pays back (a port) before one that only pleases | The Next title card; the first-steps chip of U1 goes on as "Saving for: Zoo $31 000 / $45 000" | `noSave` (looks at the project only when the residents are there) → no loss in the bot (−2 %); `noHall` → 5 % later at Metropolis and the Capital in 1 city of 3 |
| **What do I do with the shore?** (with S3) | Beach, Harbour, Embankment | A wall where homes stand low; a beach where they stand back (happiness, nothing to repair); the harbour where the factories are | Shore tiles tinted while one of the three tools is held | **not proven** (the bot has no shore) |

What a new thing must **not** be: one more building that every house wants in reach. A clinic is close to that (plan 1 left the hospital out for this reason), so it gives little happiness (+5) and is bought for what its second level opens: the towers.

## 3. The new buildings and levels

### 3.1 All of them in one table

Upkeep is a month's. "Reach" is the effect's radius in tiles. Jobs in brackets are an office far from every university.

| Building | Lot | Price | Upkeep | Jobs | What it does | Opens at |
|---|---|---|---|---|---|---|
| **Village Hall** | 2 × 2, one per city | $800 | $30 | 5 | +2 newcomers a month | Village |
| → Town Hall | | +$3 500 | $100 | 15 | +4 newcomers | Town |
| → City Hall | | +$100 000 | $500 | 40 | +7 newcomers; a sight for the hotels; the Capital needs it | Metropolis |
| **Clinic** | 2 × 2 | $3 000 | $150 | 15 | +5 happiness, reach 8, for 600 residents | Town |
| → Hospital | | +$20 000 | $450 | 60 | +8, reach 12, for 2 500; level 3 houses in its reach may grow into towers | City |
| **Office** | 1 × 1 | $2 000 | $60 | 40 (20) | clean work on one lot | City |
| → Office Tower | | +$8 000 | $200 | 120 (60) | | Big City |
| → Skyscraper | | +$30 000 | $600 | 300 (150) | +2 newcomers (the best one of the city counts) | Metropolis |
| **Harbour** | 2 × 2 on the shore, one per city | $4 000 | $100 | 50 | earns $15 a month for every factory level in the city | Town |
| → Container Port | | +$25 000 | $300 | 120 | earns $40 for every factory level | Big City |
| **Hotel** | 1 × 1 | $3 000 | $80 | 15 | earns up to $400 a month from the city's sights | City |
| → Grand Hotel | | +$20 000 | $250 | 40 | earns up to $1 100 | Big City |
| **Amusement Park** | 3 × 3, one per city | $60 000 | $500 | 40 | +6 newcomers; +6 happiness, reach 10, for 4 000 | City |
| **Zoo** | 3 × 3, one per city | $45 000 | $400 | 30 | +3 newcomers; +10 happiness, reach 12, for 4 000 | City |
| **TV Tower** | 1 × 1, one per city | $50 000 | $450 | 10 | +3 happiness for every house of the city; +2 newcomers | City |
| **Beach** (S3) | 1 × 1, a shore tile | $150 | $10 | — | +6 happiness, reach 4, for 150; a flood does it no harm and it stops no flood | Town |
| **Plant trees** (S3, a tool) | 1 × 1 | $20 | — | — | a young tree; counts as forest after 12 months | Village |

New levels of what the game has:

| Building | New level | Price | Upkeep | What it brings | Opens at |
|---|---|---|---|---|---|
| House | level 4, **Tower** | grows by itself | — | 100 residents (a level 3 has 40). Grows from a full level 3 house that was at 85 happiness for 9 months, with a hospital in reach | with the first Hospital (City) |
| Shop → Shopping Mall | **Department Store** | +$12 000 | $150 | for 1 500 residents (a mall: 500), +18, reach 12, 80 jobs | Big City |
| Park → Big Park | **City Garden** | +$5 000 | $80 | for 900 residents (a big park: 300), +24, reach 8 | City |
| Factory → Modern Factory | **High-Tech Plant** | +$7 000 | $160 | 130 jobs (a modern factory: 60), no smoke at all | Big City |

Prices that change for what the game has: **Arena** $8 000 → $30 000 and from City on; **Airport** $20 000 → $60 000; **International Airport** $30 000 → $100 000 and from Metropolis on. The **School** opens at Village (Town needs one). `serves` for the levels the game has is plan 1's (§ 3.2): park 100 / 300, shop 120 / 500, school 400 / 1 200, stadium 2 000 / 5 000.

### 3.2 The rules that come with them

- **One per city.** The hall, the harbour and the three landmarks can be built once; their tool leaves the bar when they stand (§ 6) and comes back when they are gone.
- **The best one counts for newcomers**, as S1 built it for the attractions: the hall's level, one skyscraper, each landmark once.
- **An office wants a university.** An office outside the reach of every University (12 tiles) fills half of its desks. Its card says "Desks 20 / 40: no university nearby" with a button that shows the nearest school. This ties the office economy to a place: offices gather round the universities, as factories gather away from the homes.
- **The harbour sells what the factories make.** Its income is its level's rate × the levels of all working factories (a factory 1, a modern one 2, a high-tech plant 3). It stands on the shore: at least one of its tiles touches water. With 60 factory levels a harbour earns $900 and a port $2 400 a month; a city of offices earns nothing from it.
- **A hotel sells the city's sights.** A sight is: the river, the forest (both there from the start on today's map; S3 ties them to the kind of map), a Stadium, each landmark, the City Hall. Every sight fills two fifths of a hotel; the guests are shared between the hotels, never fewer than between two. A full hotel earns $400, a full Grand Hotel $1 100. Card: "Rooms 4 / 5 full · $320 a month. More sights bring more guests; more hotels share them." The river and the forest alone fill two fifths of a hotel ($160, twice its upkeep); a Capital with all seven sights fills nearly three.
- **A tower needs a hospital.** A level 3 house grows on only where a working Hospital reaches it (as level 3 needs a school today), so the player draws the centre with the hospital's place. A tower that loses its hospital stays a tower.
- **A big home expects more.** A house of level 2, 3 and 4 counts −10, −20 and −30 happiness ("A big home expects more" on its card). Without it a full centre sits at 100 whatever the tax and the crowd, and nothing the player does there shows. Tried harder too (−12 / −27 / −45): the cities were 2–5 % slower and nothing else changed, so the milder numbers stay.
- **A tax point costs 5 points of happiness**, not 3 (`HAPPY_TAX`). With more to buy, money is worth more: at 3 the city with a 14 % tax was the fastest (10 % sooner at Metropolis) *and* the richest ($280 000 in hand), so the tax was no choice. At 5 it is the richest and 5 % later, the 5 % tax is the poorest and 13 % later, and 9 % is the middle.
- **Crowded services share by places**, not one share per service as plan 1 § 3.2 has it: the residents of a house are spread over the services of a kind that reach it in proportion to their `serves`. With equal shares a small park next to a City Garden counted as half of the visitors and both looked crowded; the bot answered with parks without end.

#### As built (S2)

Crowded services, the levels as a list, the Department Store, the City Garden, the big homes and the tax point are in the game; the rules with their numbers are in `SPEC.md` (Levels, Crowded services). What differs, or was decided on the way:

- **Room for visitors, final:** shop 100 / 400 / 1 200, park 100 / 250 / 700, school 300 / 900, stadium 1 500 / 4 000: about ¾ of the start values. **Upkeep, final:** shop $10 / $60 / $200, park $15 / $40 / $120, school $150 / $400.
- **`GROW_AT[2]` stays 75.** At 80 every profile slowed down alike and `crowded` lost less against careful, not more.
- **The tax point is 5.** In today's game `highTax` was no longer the fastest at 3 once the crowds were in (5–8 % later than careful), but in the whole of this plan (the prototype of § 8) it still is at 3 and at 4 (10–11 % sooner, with ten times the money). At 5 two of its three cities stay at Big City there: **T1 looks at it again.**
- **The sign stands on six services at most**, the fullest: one put right makes room for the next. Without that limit a metropolis of the old rules showed twelve.
- **The table of the next level says what the houses really get**, now and after, with the people who live there (+1 → +6 for a shop with 828 visitors), not what an empty building gives.
- **Data for T1, H1 and E1:** a level is one more entry of `levels`, no code. The Department Store opens at City until T1 has the Big City. The records are v3 now, so T1's are v4.
- **Old saves** go on: five cities saved before (324 to 6 539 residents) all kept growing for three years with nobody at the controls, 1–17 % behind the old rules. They become less happy at once and the signs say where.

What each lever did, the bot on medium, 5 seeds; Metropolis in month (later than careful) and careful's money there:

| Switched on, one after the other | careful | `tall` | `wide` | `crowded` | `highTax` | careful's money · upkeep's share |
|---|---|---|---|---|---|---|
| nothing (R1's game) | 146 | 146 | 156 | 146 | 166 | $281 000 · 28 % |
| the crowds | 145 | 143 | 160 | 163 (+12 %) | 148 | $280 000 · 28 % |
| a big home wants more | 154 | 158 | 174 | 185 (+20 %) | 166 | $257 000 · 35 % |
| the tax point at 5 | 154 | 158 | 174 | 185 (+20 %) | 186 | $257 000 · 35 % |
| the third levels | 151 | 156 | 174 | 185 (+23 %) | 186 | $243 000 · 33 % |
| the upkeep | 152 | 158 | 175 | 187 (+23 %) | 178 | $223 000 · 38 % |

| Target of § 9 | Came out |
|---|---|
| `tall` and `wide` within ±20 % of careful | +4 %, +15 % |
| `crowded` 35 % later, or stuck below 3 000 | **not met: 23 % later.** Room at half the start values gave 21 %, stricter homes (−15 / −30) 14 %, both together 24 % and a careful city that is 11 months slower; it always loses, but nobody who overlooks a sign loses his city |
| careful's upkeep 35–55 % of its income from Town to Metropolis | 38 % (easy 27 %, hard 61 %) |
| careful's money at Metropolis under a year of income | **not met:** $223 000, about four years of its balance (before: $281 000). The crowds take a fifth; what is left needs something to buy: the projects and landmarks of T1. `attract`, which buys what there is today, has $49 000 |
| careful at Metropolis in month 150–210 | 152 (easy 134, hard 175) |
| careful buys a third level before Metropolis in every city | 5 of 5 on each level |
| `highTax` the richest, not the fastest | the richest of the ordinary profiles ($379 000), 17 % later |
| a month's step at most 1.5 × | a phone's metropolis 16.4 → 21.1 ms (1.3 ×), a desktop's 19.2 → 23.1 ms (1.2 ×); Chrome's CPU slowed 4 times, the mean of three runs |

The longest time with nothing sensible to do for careful: 2 months on easy and medium, 4 on hard. `reckless` still never needs the region, but it pays now: Metropolis in month 306 on medium (before 223), and on hard in 2 cities of 5 (before 5).

#### As built (E1)

The harbour, the hotels, the offices, the High-Tech Plant and their levels are in the game; the rules with their numbers are in `SPEC.md` (What the city lives on). What differs, or was decided on the way:

- **Prices and earnings, final.** With the table's numbers a city of factories was the richest *and* the fastest. Container Port $40 000 and $35 for each of the factories' goods (was $25 000, $40); Grand Hotel $25 000 and $24 a guest, $1 200 when full (was $20 000, $1 100); the upkeep of the offices $40 / $150 / $450 (was $60 / $200 / $600): they earn nothing, so their city was the poorest and the latest. The rest is the table's.
- **A hotel has 50 rooms, not 5,** and every sight brings 25 guests: with five rooms one more hotel often changed nothing at all, or half of everything. The sharing is the same.
- **A flood does the harbour no harm,** and its card says so. It can stand only where the water comes, a wall in front of it would take its dock from the water, and half its price every second spring was more than it earned as a Town's first harbour. It stops no flood either.
- **A map always has a place for it** (288–324 lots on the shore in eleven maps, the nearest 7–14 tiles from the first road), but the player may build it over. Then the tool says "no place" where its price was and a tap says what to do, before he saves for it. With the tool in the hand the lots on the shore are tinted; for an office, a university's reach.
- **A ghost says what it would earn** and is orange when that is less than its upkeep: the third hotel of a young city already is.
- **Closing says what it really brings.** The way-out card and the region's help count what a building earns, so nothing that earns more than it costs is ever closed to save money; a closed port is the first thing to open again. Half-empty offices in a city short of work: the school to make a university of. Ten hotels, offices with no university, a port with no factory, a port closed, levels a town cannot keep: over within 12 months on every level by the first button (`recover-check.js`).
- **The one-per-city harbour, the High-Tech Plant's missing smoke and the sights are flags in the data** (`one`, `smoke`, `sight`): the next sight is one word.
- **Records are v5,** for E1 and H1 together.

The bot, 5 seeds a level: the month of Metropolis · of the Capital, and what it had on medium at the end.

| Profile | easy | medium | hard | Minutes, medium | In hand at the Capital · a month | From the harbour and the hotels, at Metropolis |
|---|---|---|---|---|---|---|
| `careful` before E1 | 186 · 241 | 218 · 280 | 283 · 360 | 61 | $183 000 · $12 000 | — |
| `careful` | 184 · 238 | 214 · 272 | 267 · 338 | 57 | $327 000 · $15 000 | 18 % |
| `industry` | 187 · 243 | 217 · 280 | 282 · 361 | 58 | $205 000 · $14 000 | 13 % |
| `offices` | 187 · 243 | 221 · 286 | 291 · 399 (4 of 5) | 57 | $94 000 · $11 000 | — |
| `tourism` | 185 · 239 | 216 · 277 | 274 · 356 | 58 | $133 000 · $12 000 | 6 % |
| `noEarn` | 185 · 239 | 218 · 280 | 280 · 362 | 60 | $71 000 · $11 000 | — |

- **Three ways, met:** on medium 2 % apart at Metropolis and 3 % at the Capital; on hard 6 % and 11 %, the offices last. Industry is the richest, tourism the first; offices need the least land (on one bank they and industry hold about 11 200 residents, `careful` and `tourism` 9 500).
- **`noEarn` still loses little: not met.** 0–3 % later at the Capital on easy and medium, not 8–15 %; on hard 7 % later than today's `careful` (338 → 362), which itself gained as much from E1's buildings, so under 1 % later than `careful` before E1 (360). It is poorer (a fifth of the money at the Capital), but **money does not buy time**: a city grows by its newcomers, and from the Town on its homes are always ahead of them. Tried: the Container Port and the Grand Hotel with 2 and 3 newcomers of their own moved the Capital by two months, a hotel or an International Airport opened a title earlier by about the same. Nothing was forced: a hidden rule that makes a poor city slow would be worse than a choice that pays in things to buy. What the money buys is H1's towers and more room, or a thing that turns money into newcomers again and again (a festival): W1's.
- **Months with nothing sensible to do,** the longest in any of the five cities of `careful` on medium, as Village / Town / City / Big City / Metropolis: 1 / 11 / 10 / 13 / 14 before, 1 / 10 / 9 / 9 / 12 now; hard 1 / 4 / 6 / 9 / 14, now 1 / 4 / 7 / 9 / 8; easy 2 / 6 / 4 / 8 / 8, now 2 / 6 / 6 / 6 / 19. The harbour (month 64) and the two hotels (month 81) stand in the middle of the gap of months 66–99 but do not close it; in months 91–99 the player still only saves for the landmark. The Grand Hotel at City for $12 000–15 000 made City's longest wait 4 months instead of 9, but made tourism the richest *and* the fastest and the money at Metropolis 24–31 months of the balance: not taken. **The money still piles up:** 19 months of the balance in hand at Metropolis (14 before). H1 looks at both with the Hospital.

#### As built (S3)

[Plan 1 § 3.3](plan-1.md) with the Beach, Plant trees and the sights of the land is in the game; the rules with their numbers are in `SPEC.md` (The map, The land, Disasters). What differs, or was decided on the way:

- **The numbers are the start values:** by the water +8 (reach 3), trees nearby +6 (4 in 5×5), a young tree $20 and 12 months, the beach $150, $10, +6 (reach 4), 150 visitors. More would only have made every city easier: see the targets.
- **Four kinds of map, a row on the start screen and in the question before a new city,** with one line on what to do there; the same line heads the first steps. Random (at first) takes the kind from the seed. River maps are the old ones to the tile. The Lakes have the nearest shore about eight tiles from the open field, so that the first streets can use it. `tools/map-check.js`: 200 maps of each kind have the field, the airport's lot and five of 3×3, a harbour's lot on a shore a road reaches, and at least 1 800 tiles of land for the Capital (the bot's cities use 1 464 to 1 711).
- **One meaning of the colours for every tool:** cyan = it does well here, as E1 had it. The House tool alone has pale, yellow and red as well. The legend is **one strip over the toolbar,** not a line in the tip: a finger has no tip, and it is there before the first tap. The tip has the figure and the two strongest parts.
- **The announced flood is one story:** the way-out card of R1 with a trouble `rising` (how many buildings, what the repair would cost, a wall with one button), its chip, and in the flood itself the alert that was there. The card opens by itself only when a wall can still help. Homes on the first row of the shore cannot be walled, there is no tile before them: the card says so. With nothing in danger there is only an alert.
- **A beach takes no harm** and is no wall, like the harbour. It is a sight of the city, and so is a forest of 120 trees; the river itself is none any more, so on a Plain without a beach the hotels start two sights poorer than before.
- **Planting is no loop:** a tree is paid back only in the month it was planted, a felled one never; building on a grove costs $20 a tile as in every forest. A grove takes four tiles for less than half of a park's points.
- **A road before a new shop.** `recover-check` found that the way-out card offered more work to a city whose workplaces were cut off from the road; the road comes first now.
- **Records are v6.**

The bot, 5 seeds a level, the month of Metropolis · of the Capital:

| Profile | easy | medium | hard | Minutes, medium | What it did on medium at the end |
|---|---|---|---|---|---|
| `careful` before S3 | 184 · 238 | 214 · 272 | 267 · 338 | 57 | — |
| `careful`, River | 184 · 238 | 214 · 273 | 261 · 329 | 59 | 49 parks |
| `careful`, Lakes | 183 · 238 | 213 · 271 | 263 · 330 | 59 | 46 parks |
| `careful`, Forest | 182 · 235 | 209 · 268 | 256 · 324 | 58 | 44 parks |
| `careful`, Plain | 183 · 237 | 210 · 269 | 260 · 328 | 57 | 44 parks |
| `nature` (homes where the tint is best, walled) | — | 217 · 276 | 274 · 351 | 59 | 42 parks, 83 walls |
| `inland` (as `careful`, which keeps off the shore) | — | 214 · 273 | 261 · 329 | 59 | 49 parks |
| `riverside` / `embanked` / `beach` (one bank) | — | 222 / 227 / 225 | 295 / 287 / 284 | — | a flood damaged 429 / 107 / 605 buildings per city |
| `planter` | — | 214 · 273 | 260 · 329 | 58 | a grove in every quarter |

- **Met:** the four kinds within ±20 % (they are within 3 %); the Capital in 5 of 5 cities on every kind and level; `beach` and the wall within ±10 % (1 %); the hour (57–59 minutes on medium).
- **Not met, and left so: `nature` is not 5–15 % sooner than `inland`** (it is 1 % later on medium, 5 % on hard, where the walls and the floods cost more than the parks it saves), and it builds 14 % fewer parks, not a third. `riverside` without walls is 2 % later than `nature` on medium and 8 % on hard, not 15 %. **Plain is not the latest.** The reason is the one E1 found: a city grows by its newcomers, and a careful city has enough happiness on any land, so happiness that costs nothing saves parks and money but no time. The points it would take to make nature the faster city would make every city easier, and the bot's streets are a fixed grid: it cannot build round a grove or along a shore as a player can. What the kinds do change is where the first streets go, when the bridges come, and what a flood costs.
- **Months with nothing sensible to do,** the longest in any city of `careful` on medium as Village / Town / City / Big City / Metropolis: 1 / 10 / 9 / 9 / 12 before; now River 1 / 16 / 7 / 13 / 10, Lakes 2 / 13 / 4 / 5 / 12, Forest 1 / 11 / 4 / 9 / 5, Plain 2 / 12 / 8 / 11 / 5.

#### As built (H1)

The Clinic, the Hospital and the Tower are in the game; the rules with their numbers are in `SPEC.md` (Towers, Crowded services, Happiness). What differs, or was decided on the way:

- **Towers rise one at a time.** Every four months (`TOWER_MONTHS`) each working hospital lets one ready block in its reach grow, the nearest first. As planned (every ready block at once) one hospital made 4 000 empty places in a month: nobody needed a new home for a hundred months, and half of the last ten minutes was waiting. H1 alone had one in two months; with E1's income a tall city was then a Capital after 53 minutes and `careful` after 54, so it is four now: more homes are built by hand, a second hospital is worth its price, and it means less waiting too (months 150–290 with nothing sensible to do: `careful` 37 → 32, `tall` 65 → 53). A block that is ready says how many are before it. A burnt tower grows back beside this line as soon as its people are home again.
- **The Hospital serves 4 000 residents**, not 2 500: towers fill its reach by its own work, and at 2 500 the sign "too few hospitals" never left from month 228 on.
- **"Where is my centre":** the ghost of the Clinic says what a hospital there would bring: "72 apartment blocks may become towers, +4 320 residents". The clinic's own card says the same for the place where it stands. The card of an apartment block lists what a tower needs, each line with its own state, and one button for what is missing: improve the clinic, open the hospital, or show the way to more happiness.
- **When the land is full** the People card names both ways, tall and wide, with a button for each (`LAND_FULL`, `LAND_OVER`); the bridge only where there is land over the water.
- **The clinic pays for itself at Town:** +5 happiness for some thousand people is about one newcomer a month more, its $150 are back after about ten months. It is no duty: `across` never buys one and is the fastest at the Capital.
- **Nothing is stored for it.** Old saves load and play on, no house is a tower until a hospital stands. The records are v5.
- **The bot:** `tall` (hospitals early, no bridge, work in levels, gardens and department stores for the towers), `across` (no clinic, a bridge), `oneBank` (careful with hospitals and no bridge), `noTowers` (one bank, no hospital); `careful` buys a clinic at Town and a hospital when homes run short. Two new columns: the share of idle months in the thinnest ten minutes, and the builds up to the Capital.
- **In Russian the clinic is "Клиника"**: "Поликлиника" does not fit the toolbar of an upright phone.

The bot with E1 and H1 together, **before W1's wishes** (with them: below), 5 seeds; Metropolis / Capital in month, minutes at ▶ with 3 s a build (all 5 cities a Capital where nothing else is said):

| Profile | easy | medium | hard | builds, medium | in hand at the Capital, medium |
|---|---|---|---|---|---|
| `across` (wide, no clinic; E1's `careful`) | 184 / 238, 54 min | 214 / 272, 57 min | 267 / 338, 69 min | 822 | $334 000 |
| `careful` (both ways) | 186 / 240, 50 min | 216 / 275, 58 min | 269 / 339, 69 min | 764 | $353 000 |
| `tall` | 192 / 246, 49 min | 236 / 297, 55 min | 290 / 361, 67 min | 544 | $104 000 |
| `industry` | 190 / 246, 50 min | 222 / 285, 56 min | 283 / 360, 71 min | 704 | $206 000 |
| `offices` | 190 / 246, 48 min | 229 / 294, 58 min | 293 / 404, 78 min | 690 | $119 000 |
| `tourism` | 187 / 241, 50 min | 218 / 277, 55 min | 279 / 353, 71 min | 692 | $231 000 |
| `oneBank` | 187 / 240, 47 min (4 of 5) | 216 / 274, 53 min (4 of 5) | 292 / 342, 64 min (4 of 5) | 589 | $297 000 |
| `noTowers` | 183 / never | 213 / never | no Metropolis in most | – | – |

| Target | Came out |
|---|---|
| the six ways (`tall`, `careful`, `across`, `industry`, `offices`, `tourism`) a Capital in 4 of 5 on medium, within 10 % of each other | 5 of 5 on every level; month 272–297 on medium, 9 % apart |
| the fastest of them on medium after 55–65 minutes | 55–58. `oneBank`, `careful` that never crosses the river, takes 53 in 4 cities of 5 |
| `offices` on hard not worse than with E1 alone | month 404 in 5 of 5 cities (399 in 4 of 5) |
| `tall` with a fifth fewer builds than `across` | a third fewer |
| Metropolis in month 225–250 for both | `tall` 236; **`across` 214**: slower only by making its waits longer |
| `noTowers` never a Capital | never |
| `thrifty` 20–35 % later at Metropolis | 38 % (month 297) |
| no ten minutes of `tall` with more than a third of the months idle | **not met:** 62 % in the ten minutes from month 209 on, while the City Hall and the International Airport are saved for (this plan's prototype: 48 % at the end); `across` 45 % at month 57 |

**Waiting.** Months with nothing sensible to do in `careful`'s city on medium, against E1 alone: months 150–220 got shorter (19 → 15), 80–110 and 220–290 longer (8 → 11, 8 → 17: a hospital brings homes enough for a while), and **Town to City stayed as it was** (10 of the 25 months 55–80). **The money piles up further:** 21 months of the balance in hand at the Capital for `careful`. The festivals look at both.

**Not done, for the owner:** a tower raised by a tap for a price. It would give the tall city something to do in its thin minutes, but it is against "a house grows by itself", and a child would have to tap a hundred houses.

**For S5:** a 14 % tax is a Capital in month 281 on medium, level with `careful`, and with $1.6 million instead of $353 000 in hand (in 3 of 5 cities; the others stop short of the Capital). The tax is no real choice late in the game.

**With W1's wishes** (which came to the game just before H1; the bot answers them, 5 seeds):

| Profile | easy | medium | hard |
|---|---|---|---|
| `across` | 173 / 225, 51 min | 200 / 257, 56 min | 255 / 325, 67 min |
| `careful` | 171 / 220, 46 min | 198 / 253, 52 min | 251 / 336, 67 min |
| `tall` | 180 / 231, 46 min | 214 / 273, 52 min | 271 / 368, 69 min |
| `industry` | 173 / 226, 46 min | 206 / 266, 56 min | 259 / 365, 73 min |
| `offices` | 176 / 228, 45 min | 211 / 282, 59 min | 262 / 372, 73 min (4 of 5) |
| `tourism` | 171 / 221, 46 min | 198 / 256, 53 min | 253 / 338, 69 min |
| `oneBank` | 170 / 220, 44 min | 195 / 249, 49 min | 256 / 323, 62 min |
| `noWishes` | 183 / 237, 49 min | 212 / 273, 55 min | 265 / 333, 68 min |

All are a Capital in 5 of 5 but the one marked; `noTowers` never is. The idle months are fewer (`tall`'s thinnest ten minutes 48 % instead of 62 %, `careful`'s 33 %). **The hour is too short now: not met.** `careful` takes 52 minutes on medium (55 with W1 alone), `tall` 52, `tourism` 53, and `offices` is 11 % behind `careful`. The towers' pace does not mend it: one in 5, 6 or 8 months gives `careful` 52–53 minutes and `tall` 52–53. What shortens the hour is the wishes' newcomers on top of E1's money, so it stays at four; the next session that sets the balance looks at `WISH_DRAW` or at the titles' numbers.

A clinic is a wish too ("My knees hurt, and the doctor is so far away!"), and so is a hospital for a clinic that is too full: about five of the 27 wishes of `careful`'s city.

Cost: `perfCity('capital')` with the real towers has 15 600 residents and meets every target of `perf-check --quick` on a slowed phone in two runs of three (the fires with a flood are at the edge, 52.5 to 56.4 frames a second); its month's step takes 12 ms.

### 3.3 Each new building: its card line and its look

The look is given for `render/sprites.js` as it draws today (`box`, `gableU` / `gableV`, `cylinder`, `flat`, `windowsLeft` / `windowsRight`, `groundEllipse`, `tree`, `lot`; one `drawX` of 20–45 lines per look). A level is the same drawing grown, so a child sees the same building get bigger.

| Building | Card, one line | Look | Art |
|---|---|---|---|
| Village Hall | "The heart of the city: 2 more newcomers a month. It grows with the city." | A wide cream `box`, one floor, a red `gableU` roof; in the middle of the roof a small square turret with a white clock disc; a flag pole with a red flag at the door; a paved `lot`. | 1 drawing, ~35 lines for the three levels |
| Town Hall | "4 more newcomers a month." | The same body one floor higher (two rows of windows), the turret now a clock tower with a pointed roof, light steps to the door. | level |
| City Hall | "7 more newcomers, and a sight for the hotels' guests. A Capital needs it." | A stone body with a row of thin light columns on the front, the tower replaced by a green dome (a `cylinder` with a half ellipse) and a gold spike, two small `tree`s. | level |
| Clinic | "A doctor nearby: happier houses, for 600 residents." | A white `box`, one floor, a flat roof with a red cross (two `flat` bars) on it and one on the front wall; a small white van with a red stripe on the lot. | ~30 lines for both |
| Hospital | "For 2 500 residents, a wider area, and big houses nearby may grow into towers." | Three floors and a lower side wing; on the roof a round landing pad with an H; the cross on the wall. | level |
| Office | "40 clean jobs on one lot. Far from a university only half of the desks are filled." | A slim `box` 2.2 tiles high with blue-grey glass (dense window rows), a flat roof with an aerial. | ~25 lines for the three |
| Office Tower | "120 jobs on the same lot." | 3.5 tiles high: two stacked `box`es, the upper one narrower, darker glass. | level |
| Skyscraper | "300 jobs on one lot, and 2 more newcomers: the skyline is seen from far." | 4.5 tiles high, three steps back, a spire and a red light. The builder checks the sprite box of a 1 × 1 building for this height; the tap target stays the lot. | level |
| Harbour | "Ships take what the factories make: $15 a month for every factory level in the city." | A grey quay over the whole lot; a brown shed with a `gableV` roof on the land side; a yellow crane (two thin legs and a boom) on the water side; three small containers (red, blue, green). | ~40 lines for both |
| Container Port | "$40 a month for every factory level." | A second, taller blue gantry crane; containers stacked three high in rows; a ship: a long dark low `box` with a white bridge at the quay. | level |
| Hotel | "Guests pay to see the city. More sights bring more guests; more hotels share them." | A cream `box` 1.8 high with a red `gableU` roof, a dark balcony bar under each window row, a striped awning over the door, a sign on the roof. | ~25 lines for both |
| Grand Hotel | "A full Grand Hotel earns $1 100 a month." | 3 high, a dark mansard floor set in a little, two tiny corner turrets with cone tops, a gold sign and a flag. | level |
| Amusement Park | "Families move here for it: 6 more newcomers a month, and happier houses around." | A green fenced lot; a big wheel (a ring, eight spokes, a coloured dot at each end, on two legs); a red and white striped tent (a low `cylinder` and a cone); a coaster hump on thin posts; two `tree`s. The wheel may turn with the frame clock, as a fire flickers. | ~45 lines, the dearest drawing |
| Zoo | "The happiest neighbourhood: a big bonus in a wide area, and 3 more newcomers." | A green lot cut into four pens by sand paths and low fences; an arch with a sign at the road; a blue pond, a grey rock, a giraffe (a thin yellow `box` with brown dots) and an elephant (a grey `box` with a small head); four `tree`s. | ~40 lines |
| TV Tower | "Every house in the city is a little happier (+3), wherever it stands." | A thin concrete shaft 5 tiles high (two `cylinder`s, the upper thinner), a wider pod with a window band at two thirds, a red and white striped mast. | ~20 lines |
| Beach | "Sand by the water: happier houses nearby. A flood does it no harm, and it stops no flood." | Sand `flat` over the tile with a light foam edge on the water side, a striped umbrella, a blue towel; drawn per tile like the embankment. | ~15 lines |
| Tower (house) | "100 residents. Grows from a very happy full house, with a hospital nearby." | The level 3 block 3.4 tiles high with its balconies, a flat roof with a water tank and a green roof garden; the houses' three colours kept. | ~20 lines |
| Department Store | "For 1 500 residents, a wide reach." | The mall one floor higher, a glass corner over two floors, a big roof sign, an awning along the whole front. | ~15 lines |
| City Garden | "A fountain and flowers: the best park, for 900 residents." | The big park's lawn with a round fountain (a low basin and white jets), a ring of coloured dots, a small round pavilion, three `tree`s. | ~20 lines |
| High-Tech Plant | "130 jobs and no smoke: homes may stand next to it." | The modern factory's hall in white with a blue glass band, dark blue solar panels in rows on the roof, a dish; **no chimney and no smoke puff**. | ~20 lines |

About 350 lines of drawing in all, spread over five sessions (§ 9); the toolbar icons come from the same functions (`Renderer.toolIcon`).

**As built (session A1).** All of the table is drawn, in `render/sprites-city.js`; nothing of it can be built in the game yet. The later sessions wire the rules and give `BUILDINGS` the same keys. `drawBuildingSprite`, `SPRITE_HEIGHT` and `SPRITE_VARIANTS` of `render/sprites.js` know these looks (the type, with 2 or 3 for its level, as `shop2` today):

| Look | Function | Variants |
|---|---|---|
| `hall`, `hall2`, `hall3` | `drawHall(c, level)` | 1 |
| `clinic`, `clinic2` | `drawClinic(c, level)` | 1 |
| `office`, `office2`, `office3` | `drawOffice(c, level, variant)` | 3: blue, green, violet glass |
| `harbour`, `harbour2` | `drawHarbour(c, level)` | 1 |
| `hotel`, `hotel2` | `drawHotel(c, level, variant)` | 2: pink, orange |
| `amusement`, `zoo`, `tvTower` | `drawAmusement(c)`, `drawZoo(c)`, `drawTvTower(c)` | 1 |
| `beach` | `drawBeach(c, variant)` | 32, **not random**: see below |
| `sapling` (Plant trees) | `drawSapling(c, variant)` | 3 |
| `house`, level 4 | `drawHouseTower(c, variant)`, called by `drawHouse` | 8, the colours of level 3 |
| `shop3`, `park3`, `factory3` | `drawDepartmentStore(c, variant)`, `drawCityGarden(c, variant)`, `drawHighTech(c)` | 4, 2, 1 |

- **To wire (none of it is done):** `Scene.lookOf` and `buildingSprite` of `render/render.js` name only the second version; with `b.up` a number the look is the type + (`b.up` + 1). `Scene.update` and `drawSky` let a `factory` smoke whatever its level: `factory3` must not. `toolIcon` asks `BUILDINGS` for the size, so the tool Plant trees needs a line of its own there (look `sapling`, 1 × 1).
- **The beach** needs its variant from the map, not from chance: the sides with water as bits in the order of `DIRS` (1: +x, 2: +y, 4: −x, 8: −y), + 16 for the second umbrella. 0 (an icon, a ghost) shows the water on +y.
- **The harbour** is drawn one way, as planned: its dock lies on the +y side (front-left), so it looks best where the water is there; the dock has its own water, so it is whole on any shore.
- **Different from the table, so that a child tells them apart when they are small:** the hotel is pink or orange with stars on its sign (a cream house with a red roof is the hall and half of the houses), its balconies are light; the City Hall keeps red roofs on its wings (the University has a dome too); the container port keeps one crane, blue, in place of the yellow one; the zoo has a bear and flamingos as well; the department store has a shopping bag for its sign and a round glass corner.
- **The big wheel stands still.** The hook: `drawBigWheel(c, u, v, z, r, angle)` with `WHEEL`; leave the call out of the sprite and draw it every frame with `run.time` as the angle and `drawInFront` after it, as the flames are. The tent stands before the wheel, so it would be drawn again too.
- **Heights** (px over the ground): tower 130, office tower 134, skyscraper 184, TV tower 205; the highest before was the International Airport's control tower with 100.
- **Cost:** all 130 looks at the largest zoom of a phone (pixel ratio 3, which the game caps at 2.5) are 257 MB of images, before 133 MB for 57; only what has been on the screen is kept, and at the normal zoom all of them are 23 MB. The slowest new drawing takes 4 ms there, once.

### 3.4 Left out again, and why

Plan 1 § 5 left out "a fourth house level" (stretches the same rule) and "new buildings (town hall, hospital, harbour)" (new art is a plan of its own). The owner turned that round (D9). The answers to the reasons given: the fourth level does not stretch "tall or wide", it adds a condition with a place (the hospital), and the hospital is not a third cover building, because its happiness is small and its point is the towers.

| Idea | Why not, again |
|---|---|
| Farm | It asks the shop's question (cheap work at the start) and takes the land the first homes need. |
| Train or bus station | Where it stands would not matter without trips, and trips are the traffic plan 1 left out. |
| Power plant, water tower | A second network that is the road again. |
| Police | Plays like the fire station without the fire: a cover building with nothing to see. |
| Museum, theatre, cathedral | More landmarks of the same kind: three already make a choice, a fourth makes a list. They are the easy way to add content later. |
| Loans | The rescue of § 7 is the loan a child cannot misuse. |
| Turning a building | The harbour is 2 × 2 so that nothing needs to be turned. |

## 4. The titles and the hour (N2)

### 4.1 Seven titles

| Title | Residents | Also needs | Opens | Newcomers for the title |
|---|---|---|---|---|
| Hamlet | 0 | — | Road, House, Shop, Factory, Park, Bulldozer | 0 |
| Village | 50 | — | Village Hall, Fire Station, Embankment, Big Park, School, Plant trees | +2 |
| Town | 300 | a School | Town Hall, Shopping Mall, Modern Factory, Helicopter Fire Station, Stadium, University, Clinic, Harbour, Beach | +4 |
| City | 1 500 | a Stadium **or** a University | Hospital and with it the towers, City Garden, Office, Hotel, Arena, Airport, the three landmarks | +7 |
| **Big City** | 4 000 | an Amusement Park, a Zoo **or** a TV Tower | Department Store, High-Tech Plant, Office Tower, Container Port, Grand Hotel | +9 |
| Metropolis | 8 000 | an Airport **or** an Arena | City Hall, International Airport, Skyscraper | +12 |
| **Capital** | 12 000 | the City Hall **and** all three landmarks | the stars (S6) | +15 |

Town was 250, City 1 000, Metropolis 3 000 (plan 1 § 3.4). Each title has one project that needs no new land (the University, the TV Tower, the Arena are a level or one lot), so a full map never blocks a title. The Capital asks for two more 3 × 3 lots: a player who did not keep them moves or sells something (§ 7).

**The 48 × 48 map holds them**, in the bot's street plan on the River map (residents when the run ended; a city that reached the Capital was stopped two years after it):

| How the city is built | Residents | Seen in |
|---|---|---|
| Three house levels, the highway's bank, the crowds ignored | full at about 5 000 | `plan1` |
| Three levels, the highway's bank, every service at its best level | full at about 8 700 | `noTowers`: Metropolis in 3 of 3 cities, never a Capital |
| Three levels, both banks, no level of a service | full at about 9 400, 85 % of the land used | `thrifty` |
| Three levels, both banks, well served | 13 800 and growing, 63 % of the land used | `stageT1`: the Capital in 3 of 3 |
| Towers, the highway's bank, work from new factories | full at about 11 300 | `builder`: the Capital in 1 of 3 |
| Towers, the highway's bank, work from levels and offices | 13 400–13 800 and growing, 48 % of the land used | `industry`, `offices`, `tourism`: the Capital in 3 of 3 |
| Towers, both banks | 13 900 and growing, 55 % of the land used | `across`: the Capital in 3 of 3 |

So Metropolis is reached on one bank with or without towers, and the Capital in three ways: tall on one bank with the work stacked in levels, wide over the river without one tower, or both. A city that neither stacks nor crosses stops short of it and is told why (the People card: "64 families found no home"). No kind of map but River was tried (**not proven**; S3's kinds of map must hold 12 000 too, or the Capital's number is set by kind).

#### As built (T1)

The seven titles with their projects, the Next title card, the hall, the three landmarks, "one per city", the four rules of § 6 and the end at the Capital are in the game; the rules with their numbers are in `SPEC.md` (Titles and their projects). What differs, or was decided on the way:

- **Prices, final, where they are not the table's of § 3.1.** With the start values `careful` had everything long before the residents came. Amusement Park $80 000 and $800 a month (was $60 000, $500), Zoo $60 000 and $600 ($45 000, $400), TV Tower $70 000 and $600 ($50 000, $450), City Hall $150 000 and $1 000 ($100 000, $500), International Airport $250 000 ($100 000: nothing asks for it, so it is what a rich Capital saves for), Arena $20 000 ($30 000: it is one side of a choice and a level a crowded stadium needs anyway). The Airport is $60 000 as planned.
- **The School opens at Village** (the Town's project) and costs $100 a month, not $150: at $150 a hard Village could not carry the one building it must have.
- **The landmarks and the visitors.** The Amusement Park and the Zoo have no limit of visitors (§ 3.1 has 4 000 each): there can be no second one and there is no next level, so a crowd sign over them would have no way out.
- **A project counts only while it works.** A title once won stays. One title a month at most, so that each has its dialog.
- **What a choice does that the others do not** is one line in the data (`choice`), with the building's own figures; the card shows it. The project the player taps becomes his goal, and the first-steps chip follows it ("Saving for: Zoo $31 000 / $60 000").
- **The card says early what can go wrong:** no free lot of that size, a project that stands but does not work and why, a balance that never gets there.
- **After a rescue a city with nobody left** gets at least $600 (`RESCUE_EMPTY`): with the School's upkeep a hard city could end with no homes and too little for one street.
- **The tax point stays at 5** (S2 asked). With the whole list to buy, `highTax` is 3 % later at Metropolis on medium with $668 000 in hand, and becomes a Capital in 1 city of 5: its homes are not happy enough to grow. On hard it is 7 % *sooner* at Metropolis (1 Capital of 5): **S5 looks at hard again.** `lowTax` is 22 % later and gets there in 5 of 5.
- **`oneSight` does lose now**: 8 % later at Metropolis and Capital in 4 cities of 5, with nothing forced: the landmarks' newcomers are what it lacks.
- **Old saves:** eight cities of the old rules (Village to Metropolis, up to 8 196 residents) keep their title by name, everything they have and what was open to them, and played on for five years. An old Metropolis goes on to the Capital with today's list.
- **Records are v4.** The table on the start screen has a line per title and a column per difficulty.
- **The toolbar:** the arrows stand in columns of their own next to the two pinned tools, so they cover nothing. On 740 × 360 seven tools between the pinned ones are in sight.
- **`across` is `careful` now:** every city that wants the Capital needs the second bank until H1's towers, so the bot's careful player crosses the river when his bank is full, and `oneBank` is the profile that does not.

The bot, 5 seeds (month of Metropolis · of the Capital · its minutes at ▶ · cities that got there):

| Profile | Easy | Medium | Hard |
|---|---|---|---|
| `careful` (= `sport`, the Arena's side) | 186 · 241 · 56 · 5/5 | **218 · 280 · 61 · 5/5** | 283 · 360 · 73 · 5/5 |
| `science` (a University for City) | 186 · 241 · 56 · 5/5 | 217 · 279 · 61 · 5/5 | 275 · 348 · 71 · 5/5 |
| `zooFirst` | 186 · 242 · 55 · 5/5 | 219 · 282 · 61 · 5/5 | 284 · 363 · 73 · 5/5 |
| `towerFirst` | 187 · 243 · 55 · 5/5 | 221 · 283 · 61 · 5/5 | 292 · 369 · 74 · 5/5 |
| `noHall` (until the Capital asks) | 198 · 254 · 58 · 5/5 | 233 · 295 · 62 · 5/5 | 293 · 364 · 74 · 5/5 |
| `oneSight` | 209 · 275 · 60 · 4/5 | 235 · 304 · 64 · 4/5 | 286 · 367 · 74 · 5/5 |
| `oneBank` | 2 of 5 · never | 215 (4 of 5) · never | 2 of 5 · never |
| `thrifty` (only what a title asks) | 269 · never | 299 · never | 325 · never |
| `noProject` | never | never: stops at City | never |

| Target of § 9 | Came out |
|---|---|
| Metropolis in month 225–250 (46–52 min), the Capital in 290–320 (60–70 min), at least 4 of 5 | 218 (44 min) and **280 (61 min)**, 5 of 5: the hour holds, in slightly fewer months, because a month with many builds is longer |
| first title within 2 minutes, no two titles more than 18 apart | 1.3 and 16 (easy 16, hard 20) |
| no profile waits over 24 months for a project at a title's residents | careful 0 (hard 14), the landmark-first and science 0 (hard 14–19). Over it: `noSave` on hard (46), and the ones that spend on everything else first or have no money (`upgrader` 119, `lowTax` 29) |
| money in hand at a title under 8 months of the balance for the profile that buys | **not met: 4 / 11 / 5 / 14 / 15** (Town / City / Big City / Metropolis / Capital; hard 6 / 3 / 5 / 7 / 2). It is no money without a use any more: careful spends down to $2 000–6 000 on each landmark, the City Hall and the International Airport, one after the other, and what is in hand at Metropolis ($109 000, was $223 000) buys the City Hall 5–11 months later. With H1 and E1 as the prototype of § 8 plays them (`builder`, 2 seeds) it is 3 / 1 / 3 / 12: the middle of the game fills, the saving for the City Hall stays. Easy keeps $441 000: its tax factor, S5 |
| `noHall` 5–12 % later | 7 % |
| landmark first within ±8 % | +0.5 %, +1.4 % |
| `sport` / `science` within ±15 % | 0.5 % |

**Waiting.** Careful's longest run of months with nothing sensible to buy or build is 9 on medium (easy 5, hard 4), and 4 after Metropolis; it lies between Town and City or while the TV Tower is being saved for (months 66–99, once 217). That is a minute and a half at ▶ and twenty seconds at ▶▶▶, but it is the thinnest place of the game: E1's harbour, offices and H1's clinic open exactly there.

#### As built (W1)

The residents' wishes of plan 1 § 3.4 are in the game (`sim/wishes.js`, `ui/wishes.js`); the rules with their numbers are in `SPEC.md` (Wishes). What differs from the plan, or was decided on the way:

- **People speak, the figure stands under them.** "My children have nowhere to play!", then "Houses with no park nearby: 8", which goes down while the player builds, then the reward. The one who speaks is on the map with the same face; hearts rise from the houses that asked.
- **Two of the seven kinds are left out: "jobs" and "homes".** The first line of the People card already says exactly that, with the button for it. So the hospital has no wish "homes" to be named in: it comes as one more kind (H1; the comment over the table shows the entry).
- **Three kinds are new**, because after City a careful city has parks, shops and schools everywhere and nothing of the plan's list was left to ask: `nicer` (the next level of a small park or shop with many houses round it), `full` (a service that is getting crowded, before the sign says so) and `big` (the hall; a project of the next title while the player has not chosen one).
- **A gap is asked for only by houses that never had the thing.** That closes the loop sell, wish, build again without a timer. The other loops (undo in the month, a neighbour closed or sold, a factory in and out, the hall sold) are played by `tools/wishes-check.js`; the thanks are always under half of what a sale loses.
- **+4 newcomers, not +2.** With +2 `noWishes` reached Metropolis in the same month as careful: what the wishes cost ate what they brought.
- **A wish is a small thing** (new): at most two months of the balance, four for the hall, with an upkeep the month can carry. Without it a Village was asked for a $500 park with $200 a month, and Town came three months later.
- **It comes earlier when nothing was built for two months** (4 months instead of 8 after the last one): that is the wait it is for.

Measured with E1 in the game (`tools/bot.js`, 5 seeds; the months of Metropolis · of the Capital, minutes to the Capital):

| | easy | medium | hard |
|---|---|---|---|
| `careful` before W1 | 184 · 238 | 214 · 272, 57 min | 267 · 338 |
| `careful` | 167 · 217, 50 min | 194 · 249, 55 min | 251 · 319, 66 min |
| `noWishes` | 181 · 234, 54 min | 209 · 268, 58 min | 262 · 329, 68 min |
| `noWishes` later at Metropolis | 8 % | 8 % | 4 % |
| the longest wait of `careful` with nothing sensible to do, as Village / Town / City / Big City / Metropolis: before W1 | 2 / 6 / 6 / 6 / 19 | 1 / 10 / 9 / 9 / 12 | 1 / 4 / 7 / 9 / 8 |
| … now | 1 / 2 / 4 / 4 / 7 | 1 / 3 / 4 / 4 / 4 | 3 / 3 / 4 / 6 / 6 |

- **The empty months 66–99 are gone:** the longest wait of a City is 4 months. Careful is asked for 22 to 30 wishes on the way to the Capital and grants nearly all, mostly by the next month: one in a Village, four or five in a Town, five to nine in each later title.
- **The hour holds, at its lower edge** (55 minutes on medium). +3 newcomers instead of +4 leaves the 55 minutes as they are and takes a point from the figure of `noWishes`, so it stays at 4. H1 brings more newcomers: the hour has to be measured again with it.
- **On hard `noWishes` loses only 4 %** (12 % before E1): it has its harbour and gets by. More newcomers for hard alone would be a rule nobody sees. Left as it is.
- **The money piles up less:** 14 months of the balance in hand at Metropolis on medium, 20 without the wishes.

`tools/recover-check.js` takes its town from `noWishes` now: a town that answered its wishes has fewer and bigger houses, and "a quarter of it", 25 houses, was all of them.

#### As built (F1)

The festivals are in the game (`sim/festival.js`, `data/festivals.js`, `ui/festivals.js`, `render/festival.js`), and the hour was set again. The rules with their numbers are in `SPEC.md` (Festivals, Titles, Money). What was decided on the way:

- **Three kinds:** a Street Fair at the hall (+8 newcomers a month, $1.5 a resident), a Concert in the Stadium (+16, $3), a City Day at a landmark (+25, $4). Four months, then four of rest, whichever it was: the rest is what the kinds share, so the dearer one is the better use of it and the dearer one to wait for.
- **The rest is four months.** With 6 + 6, the first try, `noFestival` lost nothing; with 3 + 3 the thinnest minutes of `tall` fall to 35 %, but the hall's button wants a tap every sixth month, which is the endless button the plan warns of.
- **On a low phone screen** the hall's card has no room for three more buttons: one button among its deeds opens the festivals in the same card.
- **The last three titles ask for more people, not for more money:** Big City 4 500 (4 000), Metropolis 9 500 (8 000), Capital 14 500 (12 000). There is land for it on every kind of map and on one bank. Dearer projects would only make the saving longer, and that is the idle part of the game already, so their prices stay; fewer newcomers for the titles (`DRAW_FAME`) did not move the minutes at all.
- **In a big city not everybody pays a high tax:** of every percent over 9 % the first 1 500 residents pay all (`TAX_ALL_PAY`), the others half (`TAX_OVER_SHARE`), and the budget card says so. `highTax` had $1 285 000 in hand at the Capital. With the half for everybody, the first try, `recover-check` (R2) found four towns of 180 to 217 residents on hard that could no longer get over a forgotten tax of 20 %; a small town gets every dollar.
- **The wish** "When did we last dance in the street?" comes once in a city that has a hall and has never held a festival.
- **The bot** holds the best festival it can pay for when it can spare the money (`festivals: 'spare'`); `noFestival` never does, `onlyFestivals` holds them before it saves. It also uses the shore and the strips along the water when its land is used up: before, a city on one bank stopped at 13 000 with land left.
- **Records are v7.**

The bot, 5 seeds; Metropolis / Capital in month, minutes at ▶ (all 5 cities a Capital):

| Profile | easy | medium | hard | medium before F1 |
|---|---|---|---|---|
| `careful` | 174 / 229, 52 min | 205 / 267, 58 min | 272 / 356, 76 min | 196 / 254, 52 min |
| `across` | 178 / 234, 56 min | 206 / 270, 61 min | 260 / 342, 72 min | 200 / 259, 55 min |
| `tall` | 189 / 244, 50 min | 226 / 293, 57 min | 297 / 387, 74 min | 217 / 277, 52 min |
| `oneBank` | 180 / 235, 50 min | 217 / 287, 59 min | 278 / 368, 69 min | 203 / 258, 49 min |
| `industry` | 180 / 237, 53 min | 218 / 286, 61 min | 287 / 385, 77 min | 207 / 268, 55 min |
| `offices` | 183 / 241, 51 min | 225 / 304, 63 min | 308 / 435, 86 min | 209 / 278, 58 min |
| `tourism` | 176 / 231, 51 min | 210 / 276, 61 min | 277 / 370, 77 min | 197 / 256, 52 min |
| `noFestival` | 199 / 263, 55 min | 224 / 291, 61 min | 284 / 359, 75 min | – |
| `onlyFestivals` | 177 / 233, 52 min | 220 / 281, 59 min | 275 / 387, 81 min | – |
| `noEarn` | 176 / 232, 51 min | 207 / 275, 62 min | 285 / 380, 79 min | 200 / 258, 56 min |
| `highTax` | 173 / 230, 57 min | 203 / 262, 61 min | 264 / 335, 73 min | 199 / 252, 56 min |
| `noWishes` | 188 / 246, 53 min | 224 / 287, 65 min | 273 / 365, 75 min | 211 / 271, 56 min |

`careful` on medium by the map: River 267, 58 min · Lakes 271, 59 · Forest 262, 57 · Plain 267, 56 (before: 52, 55, 50, 51 minutes).

| Target | Came out |
|---|---|
| the shortest way on medium 55 minutes or more, `careful` 57–63 | 57 (`tall`), `careful` 58. On the other maps too, but for `oneBank` in the Forest: 53 (4 of 5) |
| `noFestival` 5–12 % later at the Capital | medium 9 %, easy 15 %; **hard 1 %**: no money to spare there |
| `onlyFestivals` later too | 2 / 5 / 9 % |
| `noEarn` 5 % or more later | **not met on easy and medium: 1 / 3 / 7 %.** A dollar buys people now, but a festival is cheap enough for a city without a harbour or a hotel to hold it too |
| money in hand at Metropolis under 10 months of the balance | 7 on medium (9 before), 3 on hard; easy 17 (24 before) |
| `careful`'s longest quiet run under 6 months from City on | 3 / 5 / 4 months |
| the ten thinnest minutes under a third | `careful` 25 % (33), `across` 23, `oneBank` 36 (40; 32 with 8 seeds), **`tall` 47 (47; 43 with 8 seeds): not met.** About month 190 it has some 2 000 free places, work for everybody and nothing too crowded, and saves for the airport, $70 000 at $9 000 a month; never more than 4 such months in a row |
| `highTax` does not swim in money | $553 000 at the Capital on medium ($1 285 000), $1 805 000 on easy ($2 304 000). It is still a Capital a little sooner than `careful`: 2 % on medium, 6 % on hard (1 and 8 before) |

### 4.2 The hour, counted

The bot counts a month at ▶ as 10 s, or as its builds × 3 s when they take longer (`tools/bot.js`), so a busy month is longer than a quiet one and nothing is counted for thinking. Medium, 3 seeds, the median:

| Profile | Village | Town | City | Big City | Metropolis | Capital | Builds to Metropolis |
|---|---|---|---|---|---|---|---|
| `builder`: buys everything as it opens, one bank | 5 · 1 min | 26 · 5 | 75 · 14 | 146 · 32 | **233 · 46 min** | 307 · 59 (1 city of 3) | 530 |
| `industry`: factories, their levels, a port; towers | 5 · 1 | 26 · 5 | 79 · 15 | 151 · 32 | 239 · 47 | **300 · 57 min** (3 of 3) | 516 |
| `across`: builder that crosses the river | 5 · 1 | 26 · 5 | 77 · 14 | 147 · 31 | 238 · 47 | 299 · 60 (3 of 3) | 539 |
| `offices`: offices round universities; towers | 5 · 1 | 26 · 5 | 75 · 14 | 148 · 30 | 247 · 49 | 320 · 61 (3 of 3) | 574 |
| `tourism`: landmarks early, hotels; towers | 5 · 1 | 26 · 5 | 79 · 15 | 152 · 30 | 248 · 49 | 321 · 64 (3 of 3) | 547 |
| `stageT1`: no towers, both banks | 5 · 1 | 26 · 5 | 76 · 14 | 143 · 30 | 237 · 49 | 301 · 66 (3 of 3) | 650 |
| `noTowers`: no towers, one bank | 5 · 1 | 26 · 5 | 75 · 14 | 141 · 30 | 219 · 44 | never | 567 |
| `thrifty`: only what a title asks, no level | 5 · 1 | 26 · 5 | 90 · 17 | 180 · 37 | 295 · 64 | never | 900 |

(month · real minutes)

**What this says, plainly.**

- The fastest successful play reaches **Metropolis in 44–49 minutes** and the **last title, Capital, in 57–61 minutes**. The hour the owner asks for is the whole game to its last title. It is not Metropolis: to put Metropolis itself at 60 minutes with 3 s builds, it would need about 11 000 residents, and the last ten minutes of that would be the same streets again (the first prototype had Metropolis at 10 000: every landmark bought by month 150 and $120 000–230 000 unused at the end).
- Up to Metropolis the time is made of builds and purchases, not of waiting: a city makes 520–570 builds on the way to Metropolis (one every 5 seconds of play on average, in bursts), 145–180 of them purchases of this plan's kinds, of 22–28 different kinds; and 100–190 more in the 60–75 months from Metropolis to the Capital. The longest run of months with nothing built or bought is 5 months (50 s); a quarter of the months pass without a build (58–70 of about 240), spread thin.
- **The last ten minutes are the thinnest, and for one kind of city they are waiting.** A city of towers on one bank that has bought everything by Metropolis has two purchases of $100 000 left and waits for its towers to fill: in § 5's city 21 of the last 44 months have no build and $282 000 lie unused at the Capital. The city that builds its second town over the river is busy to the end (177 builds, 6 idle months of 61). So the content carries about 50 minutes densely for every city and the full hour for the wide one; H1's target asks for more to do in the tall city's last stretch (the lever: a dearer City Hall, or a fourth thing on the Capital's list that a tall city lacks, such as a Skyscraper).
- Thinking is not in these figures. At 5 s a build, which is nearer to a child with a finger, Metropolis comes after 59–60 minutes and the Capital after 71–77 (**a guess about people, not a measurement**; the first real players will tell).
- The first title, Village, comes in month 5: 1.3 minutes. Town in month 26 (5 minutes), City in month 75–80 (14–15 minutes), Big City about month 150 (30–32 minutes). No stretch between two titles is longer than 17 minutes.
- If the owner wants Metropolis to be the last word of the game, the names can move down by one (… City, Big City, **Capital**, **Metropolis**) with nothing else changed. It is question D10 of § 10.

### 4.3 The levels

| | Easy | Medium | Hard |
|---|---|---|---|
| `builder`: Metropolis, month · minutes | 192 · 40 | 233 · 46 | 289 · 56 |
| `across`: Metropolis | 196 · 41 | 238 · 47 | 285 · 59 |
| `across`: the Capital (3 of 3 on each level) | 249 · 54 | 299 · 60 | 369 · 76 |
| `industry`: the Capital | 252 · 51 (3 of 3) | 300 · 57 (3 of 3) | 410 · 79 (1 of 3) |
| Upkeep's share of the income at Metropolis (`builder`) | 37 % | 49 % | 85 % |
| Money in hand at Metropolis (`builder`) | $332 000 | $31 000 | $14 000 |

Easy : medium : hard is 0.82 : 1 : 1.24 to Metropolis (plan 1 aimed at 0.85 : 1 : 1.2). On hard the upkeep takes 70–90 % of the income to the end and the Capital is sure only for the city that crosses the river: hard enough without an end of the game (§ 7.3). **On easy the money piles up from Big City on** ($320 000–415 000 at Metropolis, 18 months of the balance): the lever is easy's tax factor (1.2 → 1.1), for the session that sets the levels (S5).

## 5. What is bought when: the timeline

One city of the bot (`industry`, medium, the seed with the median month, in the prototype of § 8), in windows of ten real minutes. "Balance" is the month's income less its upkeep; the dearest buy is given in months of that balance, which is how long it was saved for.

| Minutes | Months | Title | Residents | Balance a month | Builds (months without one) | Bought, with the dearest in months of the balance |
|---|---|---|---|---|---|---|
| 0–10 | 1–54 | Hamlet → Town | 10 → 846 | −$9 → $1 000 | 84 (24 of 54) | Village Hall $800, School $1 500 (4.9 months), 8 Modern Factories, 2 Shopping Malls, 3 Big Parks |
| 10–20 | 55–101 | Town → City | 865 → 2 256 | $1 000 → $2 800 | 140 (12 of 47) | Stadium $5 000 (4.4 months), Harbour $4 000, University $4 000, Town Hall $3 500, Clinic $3 000, a Helicopter Fire Station, 12 Shopping Malls; $22 000 put by for a landmark |
| 20–30 | 102–144 | City | 2 290 → 3 764 | $2 900 → $4 100 | 132 (9 of 43) | **Zoo $45 000 (11.7 months)**, Hospital $20 000, 7 City Gardens $35 000, 14 Modern Factories $21 000, 3 Universities |
| 30–40 | 145–200 | City → Big City | 3 801 → 6 098 | $4 300 → $9 400 | 93 (14 of 56) | 16 Department Stores $192 000, Arena $30 000 (6 months), Container Port $25 000, a second Hospital, 26 Modern Factories $39 000 |
| 40–50 | 201–256 | Big City → Metropolis | 6 141 → 9 015 | $9 400 → $8 800 | 91 (16 of 56) | Airport $60 000 (6.4 months), Amusement Park $60 000, TV Tower $50 000, 7 Hospitals $140 000, 8 Clinics, 6 Universities, 6 City Gardens |
| 50–57 | 257–300 | Metropolis → Capital | 9 077 → 12 021 | $8 800 → $14 000 | 31 (21 of 44) | **City Hall $100 000 (10.2 months)**, International Airport $100 000, a Hospital, a Department Store; $282 000 unused at the end |

**Read as a player:**

- **0–10 minutes.** Cheap things every month or two. The hall is the first thing saved for (two months of the balance), the School the first project (five). Nothing here costs more than half a year.
- **10–20 minutes.** The widest choice of the game: five different buildings of $3 000–5 000 open at Town, and the balance pays for one every three or four months. From minute 15 the city puts money by for its first landmark.
- **20–30 minutes.** The first big purchase: a landmark is a year of the balance, and the hospital, half a year, wants the same money. Between them the City Gardens answer the crowds.
- **30–40 minutes.** The balance doubles (the port, the towers' taxes) and the third levels soak it up: 16 Department Stores in ten minutes. This window has no single big decision in the bot's city; a player would put the second landmark here.
- **40–50 minutes.** The three biggest things of the game so far in one window ($170 000), and the hospitals that turn the centre into towers.
- **50–57 minutes.** Two purchases of $100 000 and little else: the thin end of § 4.2.

Nothing is saved for longer than a year of the balance, and the three long savings (the first landmark, the Metropolis' project, the City Hall) are the three things the Next title card names.

**Which purchases compete** (the same money, both wanted):

| When | The money | Wanted at once | What decides |
|---|---|---|---|
| Village | $300–600 a month | the Village Hall ($800), a School ($1 500, the Town's project), the first Big Park | the hall first: +2 newcomers is a fifth of the flow there |
| Town | $1 000–2 500 | Town Hall $3 500, Stadium $5 000 or University $4 000 (the City's project), Clinic $3 000, Harbour $4 000, the malls and modern factories | the project fixes the City's month; the harbour pays back in about a year with 10 factories |
| City | $2 500–4 500 | the first landmark ($45 000–60 000, a year of balance), Hospital $20 000 (towers), City Garden $5 000 each, Offices, Hotels, Arena $30 000 | landmark first = title first; hospital first = more homes on the same land. The bot's cities split on this by seed |
| Big City | $4 500–8 000 | Airport $60 000 or Arena (the Metropolis' project), Department Stores $12 000 each, Container Port $25 000, Grand Hotels $20 000, High-Tech Plants, a second landmark | the port and the hotels pay back, the stores keep the towers happy, the landmark is for later |
| Metropolis | $8 000–10 000 | City Hall $100 000, the missing landmarks ($45 000–60 000 each), International Airport $100 000, Skyscrapers $30 000, more hospitals | the Capital's list against what makes the last 4 000 residents fit |

**Does money pile up?** In hand at each title, in months of the balance (Village / Town / City / Big City / Metropolis): 19 / 2 / 2 / 1 / 5 for `builder`, and under 7 from Town on for every profile that buys (at Village it is the start money). The $294 000 of today's careful city at Metropolis is gone: `builder` has $31 000 there, the three economies $28 000–36 000. It comes back in the last stretch of a tall city (§ 4.2) and on easy (§ 4.3). The city that refuses to buy (`thrifty`) piles up $900 000: that is its choice, and it costs it a quarter of the time and the Capital. The city with a 14 % tax has $548 000 at Metropolis and is 5 % later.

## 6. The toolbar with twenty-one tools

Today the bar has 11 tools; with plan 2 it has 21 (Road, House, Shop, Factory, Office, Harbour, Park, Beach, Plant trees, School, Clinic, Fire Station, Embankment, Hotel, Stadium, Village Hall, Amusement Park, Zoo, TV Tower, Airport, Bulldozer). U1's bar shows what the city has and, greyed, what the next title opens, and scrolls with an arrow; it was tried with 22 tools on 740 × 360.

**That is enough; no groups.** A second row of group buttons costs a row of a 360 px screen for ever, and a group hides the one thing a child is looking for behind a word. Four small rules keep the scrolling bar short and in order:

1. **Road and Bulldozer are pinned** at the bar's two ends and do not scroll: they are used between any two other tools.
2. **A fixed order in four parts** with a thin line between them, so a tool never moves when a new one opens: homes and work (House, Shop, Factory, Office, Harbour) · leisure (Park, Beach, Plant trees, Hotel, Stadium) · services (School, Clinic, Fire Station, Embankment) · the city's own (the hall, the three landmarks, Airport).
3. **A one-per-city building leaves the bar when it stands** (the hall, the harbour, each landmark, the airport) and comes back if it is gone. Its levels are on its card. At the Capital the bar is 15 tools long.
4. **The levels are never tools.** Twelve of the purchases of § 3 are a button on a card ("Upgrade · $12 000" with U1's now → after table), found by tapping the building; the first-steps chip names the next one worth a look ("A Shopping Mall is crowded: tap it").

When a title opens tools, the bar scrolls to the first new one once and it pulses, as U1 does for the greyed ones. On a 740 px screen ten tools are in sight (a tool is 63 px and a 4 px gap there): the two pinned ones and eight others; from City on the rest is one swipe away. **Not proven:** this is a judgement from U1's pictures, not a test with a child.

## 7. No dead ends (N3)

S1 already keeps its own rules free of dead ends (a road gives its whole price back, a building half, also in debt; `tools/recover-check.js` repairs nine mistakes by script). What is left: the game still ends in bankruptcy, a wrong place costs half the price, a flood or a fire takes away months of growth with no way to get them back, and the way out is in no one place. A script that knows the repair is not a child who finds it.

### 7.1 Seven rules

1. **The region steps in; the game does not end.** After the level's months in debt *with a month that still loses money* the region pays the debt, leaves a little money, closes the dearest buildings until the month is not negative any more, and the news costs newcomers for a while (§ 7.3). There is no game-over screen in the game any more. A city in debt whose month is positive is paying back and is left alone: without this the bot's city that closed its dear buildings at once was still "rescued" in the fourth month.
2. **Close and open again.** Every building with upkeep has a **Close** button on its card: no upkeep, no effect, no jobs, a "closed" sign on the map (a grey board over the door; with 😊 on it is drawn pale). **Open again** costs 3 months of its upkeep. Closing is free, so it is the first way out of a month in the red, and it loses nothing that was paid for.
3. **Move.** A building's card has **Move · $X** (a fifth of what it and its levels cost): the ghost follows the finger as for a new building, the levels and the visitors' count go with it. Houses do not move (a cottage is $100 and its people would have to follow), roads do not need to (they give their price back). Not while it burns or is damaged.
4. **Undo.** A building demolished in the month it was built gives its whole price back. A wrong tap costs nothing. (Nothing can be won by it: happiness, jobs and money are counted at the month's end.)
5. **People wait for their home.** The residents of a damaged or burnt house are not lost at once: when the house is repaired or rebuilt within 6 months they come back in the next month (as many as the house then holds). After that they are gone and the house fills with newcomers, as today. The house's card says "Its 40 residents wait 4 more months for the repair".
6. **Rebuild as it was.** A ruin's card, and the banner after a fire, has **Rebuild · $X**: half the building's price, the building back with its levels but a house one level lower and empty. "Rebuild all 5 · $1 100" does a burnt quarter in one tap. Clearing a ruin costs $5, as today.
7. **The highway never stops.** The newcomers of a month are never fewer than the highway's own share (4 / 2 / 1 on easy / medium / hard), whatever the jobs, the happiness and the region's bad news take away. A city that everybody left is slow, not dead; S1's "nobody moves into a house under 25" still says where they can go, and the People card says which homes those are.

Repairs can be paid in part: **Repair all** on the flood banner repairs as many as the money allows, the homes first and the cheapest first, and says "7 of 12 repaired; $1 800 more for the rest". Disaster relief (money from nowhere after a flood) is left out: rule 5 does the same without a gift.

### 7.2 One card for a trouble: the way out

A trouble shows as one chip under the HUD (⚠ with a line, the place the alerts have today); a tap opens **the way-out card** (`ui/wayout.js`), and the card opens by itself once when the trouble starts. It has the same four parts for every trouble: what is wrong, what happens if nothing is done and when, up to three ways out, each a button with its figures, and the cheapest way first. The figures come from the sim without changing anything (`moneyAt(tax)` of S1, and a new `wayOut()` next to it that lists what could be closed or sold and what each brings).

```
⚠ The city spends more than it earns
  −$420 a month · $1 150 in hand · in debt in 3 months.
  In debt for 4 months, the region steps in: it closes buildings for you
  and fewer people come for a year.

  [ Close the Stadium ]     +$300 a month · nobody loses a home · open it again for $900
  [ Tax 9 % → 11 % ]        +$510 a month · happiness −10 · 2 fewer newcomers
  [ Sell the Airport ]      +$30 000 now and +$1 000 a month · it brought 8 newcomers a month
```

| Trouble (the chip) | When | The card's ways out, in this order |
|---|---|---|
| "The city spends more than it earns" | the month's balance is negative and the money lasts under 12 months | close the building whose loss hurts the fewest houses; the lowest tax that turns the month; sell the dearest thing nobody uses |
| "In debt: the region steps in in N months" | money below zero | the same three, and the line of what the region will do |
| "People are leaving" | fewer residents than three months ago | the largest cause from the People card with its button: "Tax back to 9 %", "Open the factories again", "12 houses have nothing nearby: show me" |
| "N buildings burned down" | after a fire | Rebuild all · $X; rebuild the homes only · $Y; a fire station here · $1 000 (its cover drawn) |
| "N buildings are flooded" | after a flood | Repair all · $X (or as many as the money allows); "Their residents wait 6 months"; wall this shore · $Z |
| "Homes stand empty" | 10 or more empty homes for 6 months | the People card's cause; "Sell 14 empty homes and their dead-end roads: +$1 900" |

A building that is itself the trouble says so on its own card, as U1 built it (the card opens with what is wrong and one button): a factory near homes "Its smoke reaches 9 houses" with **Move · $80**; a park "Visitors 0 / 100: nobody lives in its reach" with **Move · $30**; a closed building "Closed. It would cost $300 a month" with **Open again · $900**.

### 7.3 What bankruptcy becomes

| | Easy | Medium | Hard |
|---|---|---|---|
| Months in debt and losing money before the region steps in (today: months in debt before the end) | 6 | 4 | 3 |
| It pays the debt and leaves | $3 000 | $1 500 | $500 |
| It closes | the buildings with the highest upkeep, one by one, until the month is not negative (never a home, a road or a wall) | the same | the same |
| Fewer newcomers after it | 2 a month for 6 months | 4 for 12 months | 6 for 24 months |
| The city's record | marked "with the region's help" and how often | the same | the same, and no Fast or Rich star (S6) |

**Hard is still hard**, by time and not by an end: its city is 30 % slower than medium's to Metropolis as it is (§ 4.3), its upkeep takes four fifths of the income, a rescue there leaves $500 and two years with the highway's one newcomer a month, and opening the closed buildings again costs three months of their upkeep each. What a hard game cannot do any more is throw an hour away.

**What demolishing gives back:** as S1 built it (a building half, a road all, also in debt), plus the undo of rule 4. Not more: at 100 % always, every purchase could be tried and taken back, and saving for a landmark would decide nothing.

### 7.4 Mistake by mistake

| The mistake | What it does today | The way back | What it costs | In the bot (medium) |
|---|---|---|---|---|
| All the money spent | nothing can be bought | wait a month; undo this month's buildings; sell (half, a road all) | time | `noSave`: no loss (2 % sooner) |
| The tax too high | happiness and newcomers fall; under 20 a fifth leave each month | the slider back; the card's first row is "Tax back to 9 %" | the people who left come back as newcomers | `taxShock` (17 % for two years): no resident lost, Metropolis in the same month |
| Upkeep above income | debt, then the end of the game | close, tax, sell from the card; or the region does the closing | a closed building gives nothing; 3 months of upkeep to open it; after a rescue fewer newcomers | `broke` (closes at once): 3 months in debt, no rescue, no resident lost · `brokeWait`: 4 months in debt, one rescue, a year of 4 fewer newcomers, no resident lost |
| Factories among the homes | −20 for the houses in the smoke | Move · $80 (a modern factory $380); late in the game a High-Tech Plant has no smoke | a fifth of the price | `smoke` (three factories among the first homes, moved two years later): Metropolis in the same month |
| A service in the wrong place | upkeep for nothing | Move, or undo in the same month, or close | a fifth of the price | **not in the bot** |
| Dear things too early | the upkeep eats the balance | Close; open again when the city can carry it | 3 months of its upkeep | `early` (a stadium, a university, a clinic and four fire stations at Town): no month in debt, 2 % later |
| A burnt quarter | ruins; the houses start again as cottages | Rebuild all, one level lower, for half the price | half the price, one level of growth | `burnt` (25 homes): 31 % of the residents gone, back after 17 months, 5 % later (today's rule: 48 %, 26 months, 18 % later) |
| A flooded quarter | every flooded home loses its residents | repair within 6 months and they come home; repair in part when money is short | the repairs, as today | `flood` (45 buildings, noticed after 3 months): 63 % gone while they wait, all back 3 months after the repair, 3 % later (today's rule: back after 46 months, 24 % later) |
| Everybody leaving | newcomers can fall to zero | the highway's share always comes; the People card's cause | time | `exodus` (a 20 % tax and four fifths of the work closed for ten months): 63 % gone, back after 33 months, 15 % later |
| Homes far ahead of the people | empty streets and their upkeep | sell the empty homes and the roads | half the homes' price | `greedy`: 50 % later, Metropolis in 2 of 3 cities · `spender` (every dollar at once, no look at the upkeep, never learns): 52 % later, Metropolis in 2 of 3 cities, never in debt |
| No lot left for a big building | a title cannot be had | each title has a project without new land (§ 4.1); Move makes room | a fifth of what is moved | **not in the bot** (it keeps lots free) |

### 7.5 Bot targets for the ways back

Medium, 5 seeds, each against `careful` of the same seed; today's game where Metropolis is still 3 000 residents, so these are **start values** taken from the prototype's larger city:

- No city of any profile on any level ends. `recover-check.js` repairs each mistake with the first row of the card alone.
- `early`, `taxShock`, `smoke`: Metropolis at most 5 % later.
- `broke`: out of debt within the level's months in every city, no resident lost, no rescue. `brokeWait`: exactly one rescue on medium and hard, none on easy (its city pays the deficit out of its balance), Metropolis at most 10 % later.
- `exodus`: the residents back within 36 months of the repair; at most 18 % later (a 20 % tax empties a city at 5 points a tax point: the dearest mistake of all, and still no end).
- `flood`: the residents back within 6 months of the repair; at most 6 % later (today's rule: 46 months, 24 %).
- `burnt`: the residents back within 20 months; at most 8 % later (today's rule: 26 months, 18 %).
- On hard, `reckless` is rescued in 20–50 % of its cities and in under 10 % on easy (plan 1 asked this of bankruptcies).

### 7.6 As built (R1)

All of § 7. The rules with their final numbers are in `SPEC.md` (Rules, Troubles and the ways out). What differs, or was decided on the way:

- **The numbers of § 7.3 are the final ones.** New beside them: `REOPEN_MONTHS` 3, `MOVE_SHARE` 0.2, `REBUILD_SHARE` 0.5, `RETURN_MONTHS` 6, `LOSS_MONTHS` 12, `EMPTY_HOMES` 10 (or 4 that are half of all homes) for `EMPTY_MONTHS` 6.
- **Loops that paid, closed.** *Living on rescues:* the region leaves half as much each further time and comes a month sooner, never under 2 months: fewer unpaid months than an opening costs. *A fire station closed until it burns:* its crew is back 2 months after it opens. *Undo of a station that has just put out a fire,* and *of a building rebuilt from its ruins in the same month:* no undo. *Moving out of a flood's reach* (a fifth of the price against half for the repair): not while the water is there. *Closing over the month's end:* 3 months to open again against one month saved.
- **Burnt homes come back sooner than planned.** A rebuilt house one level lower cannot hold all who wait for it. With the plan's rule `burnt` was 12–17 % later and full again after 20–24 months, over the target. So those who don't fit go on waiting (6 months in all) and the house grows back in half the time. The mistake now costs half the price, a level and some months of taxes.
- **A road cut off** counts like damage: the people wait 6 months, the trouble "People are leaving" names it at once and the way is "Draw a road".
- **A new street is no trouble.** A negative month counts only when the newcomers on their way into free homes do not turn it.
- **In a town nobody lives in** the money troubles put the tax back first: closing the last services there saves money and brings nobody.
- **The card stops the clock** while it is open, says so, and gives the speed back. By itself it comes once for a trouble, never over a card, a tool, a fire or a flood.
- **Undo and Demolish are one button**, by the month; the closed sign is `drawClosed` in `render/render.js`.
- **Records keep their form** (`RULES_VERSION` stays); a title or a population reached after a rescue is marked 🤝.

The bot, medium unless said, 5 seeds, against careful of the same seed (careful itself: Metropolis in month 131 / 146 / 160 on easy / medium / hard, before R1 132 / 149 / 168; no month without something sensible to do for longer than 2 months):

| Target of § 7.5 | Came out |
|---|---|
| no city ends; the first row repairs each mistake | 450 cities, none ended; `recover-check.js`: 14 mistakes × 3 levels by the first row alone |
| `early`, `taxShock`, `smoke` at most 5 % later | −19 %, +4 %, +1 % |
| `broke`: no rescue, no resident lost, out of debt within the level's months | no rescue, none lost, 3 / 4 / 5 months in debt: on hard two more than its 3, but the month is positive and the region leaves it alone |
| `brokeWait`: one rescue on medium and hard, none on easy; at most 10 % later | one rescue in 5 of 5 cities on medium and hard, and in 4 of 5 on easy; not later (16 % sooner) |
| `exodus`: back within 36 months, at most 18 % later | back within 10 months, 7 % later |
| `flood`: back within 6 months, at most 6 % later | back after 1 month, 1 % later |
| `burnt`: back within 20 months, at most 8 % later | back after 4 months, not later |
| `reckless` rescued in 20–50 % of its cities on hard, under 10 % on easy | **not met: none on any level.** The bot's reckless city still has $111 000 at Metropolis on hard; the money is too plentiful until S5 and S2 take it. A harsher debt rule would only hurt a beginner |

`early`, `broke` and `brokeWait` are sooner than careful because the test hands them buildings they did not pay for (as § 8 says); so the rescue on easy is not a fault either: the test sets the city's money to 0, where an easy city would pay the deficit out of its balance. How often real players need the rescue is **not proven**.

### 7.7 As built (R2)

R1's check played one town. In the towns of six seeds of `careful` and `noWishes` the same mistakes were real dead ends. After S3 and H1, 14 of 828 cities were still lost: a flooded quarter (4), everybody gone (8), a 20 % tax (1), third levels (1). In the end they had 2 to 84 % of their residents after four years, or all of them and a debt of $706 paid back at $7 a month. The rules as built are in `SPEC.md` (Troubles and the ways out). What was wrong, and what changed:

| Where the fault was | What it did | Now |
|---|---|---|
| **The card's order** | in debt it said "close" and "sell unused" before the repair of the homes people wait for; the park and the factory of a flooded quarter counted as unused | homes people wait for come first, as soon as one can be put right; those who wait are counted in what the city needs; damage nobody waits for comes last |
| **A way that did harm** | a tax that turned the month but kept newcomers out; empty homes sold until nobody could move in | no such tax; the homes a year of newcomers fill are kept |
| **A repair in part** | the money went to the cheapest homes, empty ones too, and the first work that was too dear ended the list; people came home and had no work | the homes with the most people waiting, with them their work, then the rest; what is too dear is left out |
| **A rule: no money** | $20 in hand, 600 people waiting, a repair at $50: they left after 6 months, and the taxes with them | **repair on credit** (`CREDIT_MONTHS` 24) |
| **A rule: a debt that is paid too slowly** | a positive month of some dollars: the region does not step in, nothing can be bought for years | over `SLOW_MONTHS` 12 the card opens and names what to sell; the same row when no way can be paid |
| **The check's player** | kept $500 before he drew a side street, built a park whatever the People card said, pulled down flooded homes with people waiting, sold empty homes for a shop while a repair would have brought the work back | he does what the People card names, buys no service the month cannot carry and keeps homes people wait for |

- **Which part did what.** The new rules with the old player leave 5 of the 14, all of them "everybody gone". The new player on the old rules leaves 7. Both are needed.
- **Credit is a loan and not a gift.** The city that borrowed has, to the dollar, what the city that paid has less the price. It is offered only when no home can be paid, only for as much as the people who come home pay back in two years, and a debt left to the region costs more than it brings. All three are in `wayout-check.js`.
- **Well again** is one rule for every case: money in hand, a balance above 0, and all residents back, or 85 % of them and 3 % more in the last half year. The easy towns that had 552 to 602 of 640 residents after four years were no dead ends: 10 to 16 newcomers a month fill such a town in a little over four years, and it was still growing. That is the price of the mistake. A dead end is a town that has stopped. With the code before R2 the rule fails on every one of them.
- **The check** plays twelve towns, six new cities or six cities of towers for each of 28 mistakes: 900 cities in 6 processes, about 50 seconds. Two mistakes are new: a quarter flooded with not a dollar in hand, and a quarter burnt down in debt. With the code before R2 it reports 21 failures.

| Months until well again, the median / the most | Easy | Medium | Hard |
|---|---|---|---|
| a quarter flooded, seen three months later | 2 / 2 | 1 / 4 | 8 / 12 |
| a quarter flooded, and not a dollar in hand | 2 / 2 | 2 / 6 | 12 / 13 |
| a quarter burnt down | 4 / 6 | 4 / 9 | 4 / 6 |
| a quarter burnt down, and in debt | 4 / 4 | 4 / 20 | 12 / 35 |
| five factories in the middle | 3 / 11 | 14 / 24 | 18 / 30 |
| a 20 % tax with no park or shop | 29 / 32 | 23 / 31 | 18 / 23 |
| everybody gone | 38 / 40 | 31 / 41 | 33 / 41 |

**The hour did not move.** On medium the bot's `careful` and its eight profiles of a mistake play the same cities as before, so § 7.5's figures are those of § 7.6 and of the sessions after it. `careful` is the Capital in month 254, after 52 minutes: under the 55 minutes of the target, as H1 already wrote (§ 3). That is for F1 and S5 to look at. On hard, `flood` has its residents back after 1 month (4 at the most) and not after 4 (43 at the most).

**Not proven:** how a child reads a debt he took on purpose. The row says the debt, who comes home and the months until it is paid; no player has tried it.

## 8. Tried in the bot

The whole of this plan was played as a what-if on the game of S1 + U1, before any of it was built: a prototype that the bot loaded with `--eval`. Each session took its rules out of it into the game and its cases into `tools/bot.js` as profiles; S6 deleted what was left. The bot's profiles (`careful`, `slow`, `greedy`, …) lay the streets and build the homes, the factories, the shops, parks, schools and stations as before; a "mayor" in the file buys what the bot does not know (the new buildings, the levels, the projects), once a month, under the policy of a case, or makes a mistake first and repairs it.

Medium, 3 seeds, up to 600 months; the median. Months of each title; "min" is real minutes at ▶ with 3 s a build; n is how many of the 3 cities got there; "wait" the longest run of months with nothing built or bought; "$ at M" the money in hand at Metropolis; "upkeep" its share of the income there; "earned" the harbour's and the hotels' share of the income.

| Case | What it does | City | Big City | Metropolis · min | Capital · min (n of 3) | Builds | $ at M | Balance | Upkeep | Earned | Metropolis against `builder` |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `builder` | buys everything as it opens, a crowd is answered with a level; one bank; work from new factories while there is room | 75 | 146 | 233 · 46 | 307 · 59 (1) | 530 | $31k | $13k | 49 % | 23 % | — |
| `across` | builder whose streets cross the river when the bank is full | 77 | 147 | 238 · 47 | 299 · 60 (3) | 539 | $29k | $8.6k | 64 % | 19 % | +2 % |
| `industry` | factories, their levels, a harbour and a port; no office, no hotel | 79 | 151 | 239 · 47 | 300 · 57 (3) | 516 | $32k | $8.7k | 62 % | 17 % | +3 % |
| `offices` | offices round its universities; no harbour, no hotel | 75 | 148 | 247 · 49 | 320 · 61 (3) | 574 | $36k | $6.2k | 68 % | 0 % | +6 % |
| `tourism` | the three landmarks early, hotels; no harbour | 79 | 152 | 248 · 49 | 321 · 64 (3) | 547 | $28k | $7.6k | 64 % | 8 % | +6 % |
| `stageT1` | the game after session T1: no clinic, tower, office, harbour or hotel; both banks | 76 | 143 | 237 · 49 | 301 · 66 (3) | 650 | $44k | $7.1k | 64 % | 0 % | +2 % |
| `slow` | builder on the bot that builds one home a month | 82 | 154 | 248 · 46 | 284 · 53 (2) | 481 | $37k | $9.0k | 62 % | 19 % | +6 % |
| `noSave` | builder that never saves for a project | 80 | 150 | 228 · 44 | 281 · 53 (2) | 490 | $94k | $13k | 51 % | 23 % | −2 % |
| `noTowers` | builder without a clinic or a hospital | 75 | 141 | 219 · 44 | never: full at 8 700 | 567 | $81k | $12k | 50 % | 19 % | −6 % |
| `noHall` | builder without a hall (bought only for the Capital) | 80 | 159 | 245 · 48 | 340 · 65 (1) | 520 | $158k | $12k | 53 % | 22 % | +5 % |
| `noEarn` | builder without a harbour or hotels | 75 | 148 | 235 · 46 | 321 · 61 (1) | 509 | $28k | $7.7k | 60 % | 0 % | +1 % |
| `oneSight` | builder with one landmark until the Capital asks | 75 | 146 | 233 · 46 | 307 · 59 (1) | 531 | $31k | $13k | 47 % | 21 % | 0 % |
| `noOffice` | builder whose work is factories and their levels | 75 | 146 | 228 · 46 | 289 · 57 (1) | 529 | $61k | $13k | 49 % | 24 % | −2 % |
| `highTax` | builder at a 14 % tax | 103 | 175 | 244 · 48 | not in 600 months | 518 | $548k | $22k | 38 % | 15 % | +5 % |
| `lowTax` | builder at a 5 % tax | 98 | 180 | 263 · 51 (2 of 3) | not in 600 months | 577 | $5.5k | $2.4k | 78 % | 14 % | +13 % |
| `thrifty` | only what a title asks for, one more park or shop where they are crowded, no level; both banks | 90 | 180 | 295 · 64 | never: full at 9 400 | 900 | $900k | $11k | 41 % | 0 % | +27 % |
| `wide` | builder that answers a crowd with one more park or shop; one bank | 80 | 152 | 1 city of 3 | never: full at 7 400–8 400 | 576 | — | — | — | — | — |
| `greedy` | builder on the bot that builds homes as fast as the money comes | 162 | 246 | 349 · 85 (2 of 3) | not in 600 months | 1 494 | $15k | $5.1k | 58 % | 2 % | +50 % |
| `plan1` | only the titles' projects; the crowds ignored | 98 | 204 | never: full at 5 000 | never | 440 | — | — | — | — | — |

On easy and hard: § 4.3.

**What the table shows.**

- **The length holds.** Metropolis in month 219–248 (44–49 minutes) for every city that buys; the Capital in month 281–321 (53–64 minutes) for those that have the room, in 3 cities of 3 for `industry`, `offices`, `tourism`, `across` and `stageT1`.
- **Three economies, one result.** `industry`, `offices` and `tourism` are within 4 % of each other at Metropolis and 7 % at the Capital, with different cities: 272, 341 and 396 buildings, an upkeep of 62–68 % of the income, and an earned share of 17 %, 0 % and 8 %. The offices' city is the poorest (a balance of $6 200 a month) and uses the least land for work.
- **The land decides the end.** `builder` puts its work into new factories and is a Capital in 1 city of 3; the cities that stack their work or cross the river are in 3 of 3. This is the decision "new land or one more level" paid out, and a player must be told in time: the People card's "families found no home" line.
- **Money stays short to the end, then is not.** Something wanted was too dear until month 216–248 in every buying city (a column the runner printed). The upkeep is 47–68 % of the income. After Metropolis the tall cities pile up (§ 4.2).
- **What ignoring costs.** The crowds and the levels (`plan1`): never a Metropolis. Levels (`thrifty`): 27 % later, never a Capital. The hall: 5 % later and the Capital in 1 city of 3. Homes ahead of the people (`greedy`): 50 % later.
- **What ignoring does not cost, so it is not proven to be a decision:** the harbour and the hotels (`noEarn`: the same month, a balance 40 % lower), the second and third landmark before the Capital (`oneSight`: the same month), saving ahead for a project (`noSave`: 2 % sooner), offices (`noOffice`: 2 % sooner). In each the money or the land is spared and nothing is won *in time* by it. The targets of T1 and E1 ask for a loss; the first lever is the Capital's list (it is what the spare money is for), the second the earners' rates.
- **Towers cost before they pay.** `noTowers` is at Metropolis 6 % sooner than `builder`: it does not pay $20 000 and $450 a month for each hospital. The towers pay back only on the way to the Capital. That is a fair trade for a choice, and H1 should keep it visible ("A hospital here: 14 houses may grow into towers, +840 residents").
- **The tax is a choice again** with 5 points of happiness for a tax point: 14 % is the richest city and 5 % later, 5 % the poorest and 13 % later.

**The ways back** (the mistake is made once, at the moment the case names; "fall" is the worst loss of residents after it, "back" the months until 98 % of them were there again, "later" Metropolis against `builder`):

| Case | The mistake and the repair | Fall | Back | Months in debt | Rescues | Later |
|---|---|---|---|---|---|---|
| `early` | a stadium, a university, a clinic and four fire stations at Town, whatever they cost a month | 0 % | — | 0 | 0 | +2 % |
| `taxShock` | a 17 % tax from month 30 to 54 | 0 % | — | 0 | 0 | 0 % |
| `smoke` | three factories among the first homes in month 10, moved in month 34 for a fifth of their price | 0 % | — | 0 | 0 | 0 % |
| `broke` | half a year after City the money is gone on an airport, clinics and levels: the month ends a third of the income short. It closes the dearest buildings when the debt comes | 0 % | — | 3 | 0 | (−9 %) |
| `brokeWait` | the same, and nothing is done about it | 0 % | — | 4 | 1 | (−4 %) |
| `exodus` | at City a 20 % tax and four fifths of the work closed for ten months | 63 % | 33 months | 0 | 0 | +15 % |
| `burnt` | 25 homes burn down a year after City; rebuilt one level lower for half the price, the people come home | 31 % | 17 months | 0 | 0 | +5 % |
| `burntOld` | the same fire under today's rules | 48 % | 26 months | 0 | 0 | +18 % |
| `flood` | 45 buildings flooded a year after City, repaired three months later | 63 % | 3 months | 0 | 0 | +3 % |
| `floodOld` | the same flood under today's rules | 69 % | 46 months | 2 | 0 | +24 % |
| `spender` | every dollar spent at once, no look at the upkeep, never learns (the bot's `reckless`) | — | — | 0 | 0 | +52 %, Metropolis in 2 cities of 3 |

The figures in brackets are not a fair "later": the test hands the city an airport and levels it did not pay for. On hard `brokeWait` is rescued once after 3 months and reaches Metropolis in the month of hard's `builder`; `broke` on hard is 5 months in debt with no rescue, and one of its three cities stood at Big City with 7 160 residents and $824 a month when the bot gave up (its own rule: three years without a build) — alive, not in debt, and slow. On easy neither comes into debt at all.

**Not proven.** The prototype is a what-if, not the game:

- **The shore.** A harbour, a hotel and a beach stand anywhere in the bot; the rule "on the shore" and the beach were not played. Nature's bonus, the kinds of map and the wishes of plan 1 are not in it at all.
- **The bot's street plan.** It lays one grid and never pulls a building down, so "the highway's bank holds 10 000" is this grid's figure; a player who replaces factories by homes gets more. The land for the big buildings is kept free for it from the Village on, as a player who plans would.
- **Moving and undo.** Only the three factories of `smoke` are moved; a service in the wrong place and the undo of a wrong tap are not played.
- **The rescue** is played only by force (`broke`: the city is given an airport and levels it could not have paid for): in 330 cities of S1's rules one went bankrupt, and in the cases here no city came into debt by itself. So the rescue is shown to work, not shown to be needed often; "how much later" is not a fair figure for it, because the test hands the city buildings.
- **The way-out card**, the toolbar and every look are designs on paper: no picture, no child.
- **Each session's own state.** Only the whole plan was played, and the game as it is after T1 (`stageT1`). The targets of § 9 for R1 and S2 are start values.
- **Three seeds.** The medians move by a few per cent between runs of 2 and 3 seeds; the sessions run 5.
- **Performance.** The what-if adds three effect maps and one pass over the services; a month step was not timed. S2's row asks `tools/perf-check.js` for it.
  **As built (session P2).** A third seeded city, the *capital* (12 400 residents on both banks, every level, the looks that wait for their session as stand-ins without a rule), is measured by `tools/perf-check.js`, which now fails when a target is missed: 55 frames a second, 50 ms, 120 MB in canvases on a slowed phone. The map is painted a few ms a frame, a small picture of the whole map fills the gaps, and the images share one limit. Figures, and what the next sessions must keep in mind: [SPEC › Performance](../SPEC.md#performance).

## 9. The build plan

This table replaces the rows S2–S6 of plan 1 § 6; S1 and U1 are built. The coordinator needs only this table and the sections it names. What plan 1 says for every session still holds: read `docs/super-mode-rules.md`; show the bot's table before and after; add the profiles the row names (one that takes each side, one that ignores the rule); keep the dirty flags of `SPEC.md` › Performance (`tools/cache-check.js`); run `tools/perf-check.js` when `render/` or the per-frame path is touched; write the rule into `SPEC.md` and, where a player notices, the three READMEs; end with `bash city-builder/tools/run-order.sh` and its own pictures. New for plan 2: a session that builds a rule of the prototype (§ 8) into the game takes it out of there and moves its case into `tools/bot.js` as a profile. **Old saves load after every session** (the row says how).

| Session | What to build | Files | Checks (bot: medium, 5 seeds unless said) | Depends on | Can run beside |
|---|---|---|---|---|---|
| **R1 No dead ends** | § 7 whole: the rescue in place of bankruptcy (no game-over screen), close / open again, move, undo in the month, residents who wait for a repair, rebuild as it was, repairs in part, the highway's floor, the ⚠ chip and the way-out card, the trouble lines on the building cards. Old saves: the new fields (`closed`, `away`, `was`, the rescues' count) are absent and mean "no"; a saved city in debt goes on. | `sim/city.js` (`monthStep`, `isWorking`, `cityDraw`, new `wayOut`), `sim/build.js`, `sim/disasters.js`, `sim/state.js`, `core/storage.js`, `constants.js`, new `ui/wayout.js`, `ui/info.js`, `ui/hud.js`, `ui/screens.js`, `render/` (the closed sign, the moved building's ghost), `index.html`, `styles.css`, language tables, `tools/bot.js` (profiles `early`, `taxShock`, `broke`, `brokeWait`, `exodus`, `smoke`, `burnt`, `flood`), `tools/recover-check.js` | the targets of § 7.5; the card on 740 × 360 in EN / RU / SV, nothing under 40 px, one window at a time; cache-check (a closed or moved building sets the flags); perf-check (the sign) | — | — |
| **S2 Crowded services and a third level** | plan 1 § 3.2 with three changes: the visitors are shared **by places** (§ 3.2 here); a building has a list of levels in the data and `b.up` is a number (an old save's `true` is 1); the **Department Store** and the **City Garden** with their looks; "a big home expects more" (−10 / −20 for levels 2 / 3); the tax point at 5 happiness if `highTax` is still the fastest. Profiles `tall`, `wide`, `crowded`. | `sim/city.js`, `sim/build.js` (`upgrade`), `data/buildings.js`, `constants.js`, `ui/info.js`, `render/sprites.js`, `render/` (the crowd sign), `core/storage.js`, language tables, `tools/bot.js`, `tools/cache-check.js` | plan 1's S2 targets, which stay (Metropolis is still 3 000 here): `tall` and `wide` within ±20 % of careful, `crowded` 35 % later or stuck, upkeep 35–55 % of the income from Town on, careful at Metropolis in month 150–210. New: careful buys a third level before Metropolis in every city; `highTax` is the richest and not the fastest. perf-check: a month step in a metropolis not above 1.5 × today's | R1 | — |
| **T1 Seven titles, their projects, the hall, the landmarks** | § 4.1 whole: the seven titles (an old save's title keeps its name: today's Metropolis becomes the new Metropolis, and the unlock numbers in the data move with it), `needs` of a title (one of, or all of) and the **Next title** card of plan 1 § 3.4 (its first half; the wishes are W1); the **Village Hall**, **Town Hall** and **City Hall**; the three landmarks; the Arena, the airports and the School as § 3.1 has them; "one per city"; the toolbar's four rules (§ 6); the saving line on the first-steps chip; the Capital's fireworks as the end of the game; records v3 (the titles changed). Profiles `sport`, `science`, `noSave`, `noHall`, `oneSight`, one per landmark first, `across` (the bot's streets over the river). | `data/milestones.js`, `data/buildings.js`, `sim/city.js` (the title loop, `cityDraw`), `sim/build.js` (one per city), new `ui/title.js`, `ui/toolbar.js`, `ui/steps.js`, `ui/hud.js`, `ui/screens.js`, `ui/fireworks.js`, `core/storage.js`, `render/sprites.js` (four drawings, six looks), `index.html`, `styles.css`, language tables, `tools/bot.js`, `tools/stage-shots.js`, `tools/perf-city.js` | as `stageT1` played it: `across` reaches Metropolis in month 225–250 (46–52 min) and the Capital in month 290–320 (60–70 min) in at least 4 cities of 5; the first title within 2 minutes and no two titles more than 18 minutes apart; no profile waits more than 24 months at a title's residents for its project; the money in hand at a title is under 8 months of the balance for the profile that buys; `noHall` 5–12 % later; `oneSight` loses something (not met in the prototype: § 8); the landmark-first profiles within ±8 %; old saves at each of today's titles load and go on; the bar on 740 × 360 with every tool open; a city of 12 000 keeps `perf-check`'s frame and month-step limits | S2 | — |
| **H1 Towers and hospitals** | the **Clinic** and the **Hospital**; the fourth house level behind a hospital (−30 for it) with its look; the hospital's ghost says how many houses may grow under it. Old saves: nothing stored; no house is a tower until a hospital stands. Profiles `tall` (towers, one bank, work in levels), `noTowers`, `thrifty`. | `data/buildings.js`, `constants.js` (`HOUSE_CAPACITY`, `GROW_AT`, `GROW_AFTER`), `sim/city.js`, `ui/info.js`, `game.js` (the ghost's tip), `render/sprites.js` (the tower, the clinic's two looks), language tables, `tools/bot.js`, `tools/perf-city.js` | `tall` reaches the Capital on one bank in at least 4 cities of 5, within ±10 % of `across`' month and with a fifth fewer builds; Metropolis in month 225–250 for both; `noTowers` on one bank never reaches the Capital; `thrifty` 20–35 % later at Metropolis; **no ten minutes of a `tall` city with more than a third of its months idle** (not met in the prototype: its last window has 21 of 44; § 4.2 names the levers); perf-check with 100 towers | T1 | E1, if the coordinator takes the merges in `data/buildings.js`, `render/sprites.js` and `tools/bot.js` (both only add there) |
| **E1 What the city lives on** | the **Harbour** and **Container Port** (on the shore: the embankment's shore test for a 2 × 2), the **Hotel** and **Grand Hotel** with the sights, the **Office**, **Office Tower** and **Skyscraper** with the university rule, the **High-Tech Plant**; the budget card's rows for what they earn. Profiles `industry`, `offices`, `tourism`, `noEarn`. | `data/buildings.js`, `sim/city.js` (the month's money, `jobsOf`), `sim/build.js` (the shore), `ui/budget.js`, `ui/info.js`, `render/sprites.js` (nine looks in four drawings), language tables, `tools/bot.js` | `industry`, `offices` and `tourism` reach Metropolis within ±8 % of each other and the Capital within ±10 %; `noEarn` reaches the Capital 8–15 % later (not met in the prototype: § 8); what the harbour and the hotels earn is 10–25 % of the income at Metropolis; no one of the three is the richest *and* the fastest | T1 | H1 (see there) |
| **F1 Festivals** (added after E1) | Money does not buy time: a city grows by its newcomers, so a rich city waits like a poor one and its money piles up (T1: 14 months of the balance at Metropolis, E1: 19). A **festival** turns money into newcomers again and again: held from the hall's card and named on the People card, one at a time, for some months, with a rest after it; its price follows the city's size. Two or three kinds that need different things (a street fair: only the hall; a concert: a Stadium; a city day: a landmark), so that what the player built decides what he can hold. It is seen on the map. The decision: a festival now, or the landmark some months sooner. | `sim/city.js` (`cityDraw`), new `sim/festival.js`, `ui/info.js` (the hall's card), `ui/people.js`, `ui/title.js`, `render/` (what is seen), `core/storage.js`, language tables, `tools/bot.js` | `noFestival` 5–12 % later at the Capital than careful; `onlyFestivals` (never saves) later too; `noEarn` now loses 5 % or more; the money in hand at Metropolis under 10 months of the balance; careful's longest quiet run under 6 months from City on; the hour holds (55–65 minutes on medium): if it gets shorter, the residents of the last titles or the titles' newcomers move, not the price of the fun | H1, W1 | S3 |
| **S3 The map matters** | plan 1 § 3.3 as written, and: the **Beach**; the tool **Plant trees**; the river and the forest count as sights only where the map has them (a beach, 120 forest tiles); the Capital's 12 000 checked on each kind of map. | plan 1's S3 files, and `data/buildings.js`, `render/sprites.js` (the beach, the young tree), `ui/toolbar.js` | plan 1's S3 targets, which stay; the Capital is reached on each kind of map by the profile that suits it (if Plain or Lakes cannot hold 12 000, the Capital's number is set by kind); `beach` and `wall` profiles within ±10 % | H1, E1 | W1 |
| **W1 Wishes** | plan 1 § 3.4, its second half, as written (`sim/wishes.js`, the chip). The wish "homes" also names a hospital when level 3 houses are full and happy. | plan 1's S4 files without the milestones | `noWishes` 5–12 % later than careful; one window at a time (the wish chip, the ⚠ chip, the cards) | T1 | S3 |
| **R2 No dead ends in every town** (added after H1) | R1's promise for every town and not for one: the way-out card puts the homes people wait for first, repairs on credit when there is no money for one, helps out of a debt that is paid too slowly, and never offers what the waiting people need. Built, § 7.7. Old saves: nothing stored. | `sim/wayout.js`, `sim/build.js` (`workOrder`, `workOnCredit`), `constants.js` (`CREDIT_MONTHS`, `SLOW_MONTHS`), `ui/wayout.js`, language tables, `tools/recover-check.js`, `tools/wayout-check.js`, `tools/run-order.sh` | `recover-check.js` ok in the towns of seeds 1–6 of `careful` and `noWishes` on three levels, and its rule for "well again" fails on every dead end of the code before; `wayout-check.js`: no loop pays; the bot's medium table unchanged | R1, S3, H1 | F1, S5 |
| **S5 Fires that grow** | plan 1 § 3.5 as written. The "Rebuild all" of R1 is its other half: with it a burnt row costs money and a level, not a year. | plan 1's S5 files | plan 1's S5 targets with one change: where it says "bankrupt" read "rescued" (`reckless` rescued in 20–50 % of its cities on hard, under 10 % on easy; careful and slow never). Easy : medium : hard to Metropolis about 0.85 : 1 : 1.25 | S3, W1 | — |
| **S6 Stars and records** | plan 1 § 3.6 without the Capital (it is T1's): the stars, shown from Metropolis on, with the limits of Fast set to this plan's months (Metropolis within 205 / 250 / 310 months on easy / medium / hard); records by kind of map; the showcase and the READMEs' pictures; what is left of the prototype (§ 8) is deleted. | plan 1's S6 files | careful wins 2–3 stars on medium; `stars` wins five 20–30 % later; a whole game by the bot to the Capital on each kind of map | S5 | — |

#### As built (S5)

The rules with their numbers are in `SPEC.md` (Disasters). What differs from plan 1 § 3.5, or was decided on the way:

- **In a station's cover a fire asks for nothing.** The plan let it damage the building for a repair of half its price. With a fire almost every month a metropolis would then have a banner, a ⚠ and a bill every month, and good cover would feel like none. Now the firefighters put it out, mend the building by the month's end for nothing, and it is told once a year. A covered metropolis has 4.5 / 8.9 / 11 fires a year on easy / medium / hard and hears of 1.0 / 1.4 / 1.5 of them. When all crews are busy the building is saved all the same: "covered" is a promise.
- **Fire goes only where there is a roof.** Parks, beaches, trees, roads and embankments stop it, and a **fire station never burns** (it did): a child would not understand the firefighters' house in ruins, and its ghost could not keep its promise.
- **Numbers:** `FIRE_SPREAD_CHANCE` 0.3 (planned 0.25) and `fireBuildings` 900 / 500 / 220 (hard planned 300). With the planned ones `noFire` was 10 % late on medium and 14 % on hard: no station would have been the better choice on hard.
- **A small town never dies of it.** One fire of chance with no station at all in towns of 150–690 residents, 3 seeds a level: 1–2 buildings in the middle, 4 at most in nine cases of ten, 7 at the worst (a quarter of the town), $100–200 to rebuild; all residents are back after one to three months. The worst of forty fires in 24 towns with **$0 in hand**, repaired only with the first row of the card: back in 3–6 months, no rescue. So the size of a fire has no cap.
- **Why it burned** is said four times: the alarm ("no fire station near"), the alert that counts, the card of the burning building, the card of what burned down. The banner counts the burnt of the last twelve months from the second one on.
- **The wish** "who will come when it burns?" makes most players build a station: the bot's `noFire` leaves it unanswered now (before, it had four stations).
- **With R2:** ruins and damage of the fires go through its ways (`workOrder`, `affordable`, `creditWay`); what the firefighters mend never does. The other towns that grow under the new fires showed one standstill that is not from a fire: "Close" could leave a balance of exactly 0 with $48 in hand, no chip and nothing that ever changes. Closing and the tax leave at least a dollar now. In `tools/recover-check.js` the player no longer sells homes for a shop while everybody has work.
- **The money of the levels was left alone**: F1's festivals change it at the same time.

Ten seeds, before R2 and F1; month of Metropolis (careful: / Capital):

| Profile | easy | medium | hard |
|---|---|---|---|
| `careful` | 171 / 221, 46 min | 197 / 253, 51 min | 250 / 325, 67 min |
| `noFire` | 182 (+6 %) | 231 (+17 %) | 315 (+26 %) |
| `noRepair` (5 seeds) | 211 in 3 of 5 | never | never |
| `slow` | 181 | 207 | 249 |
| `reckless` | 288 | never | never |

| Target | Came out |
|---|---|
| `noFire` 10–20 % later on medium, 20–35 % on hard | 17 %, 26 % |
| `noRepair` at least 30 % later | in 3 cities of 5 a Metropolis on easy (+23 %), in none on medium and hard: a player who never rebuilds in 40 years stops at about 5 600 and 1 700 residents |
| careful's stations and repairs 5–10 % of its income | 4.1 / 6.2 / 8.8 % |
| `careful` and `slow` never rescued | none of 60 cities |
| `reckless` rescued in 20–50 % on hard, under 10 % on easy | 3 of 10 on hard, none on easy and medium |
| easy : medium : hard 0.85 : 1 : 1.25 | 0.87 : 1 : 1.27 |

`careful` is as fast as before S5 on every level (171 / 196 / 251) and has nothing sensible to do for at most 2 / 3 / 4 / 4 / 5 months in a row (Village … Metropolis, medium). `greedy` and `reckless`, who build hundreds of empty homes and hardly a station, are a sixth to a third slower to Town than before on medium: more buildings, more fires.

With R2 and F1 (six seeds, main without S5 → with it): `careful` is a Metropolis in month 174 / 205 / 272 → 176 / 204 / 273 and the Capital in 229 / 266 / 356 → 230 / 266 / 361, so the hour stays an hour; `noFire` 174 / 201 / 267 → 191 / 232 / 323, 9 / 14 / 18 % after `careful`. `reckless` on hard: rescued in 1 of 6 before, in none after; its small towns stop growing before they go into debt.

#### As built (S6)

The stars with their figures are in `SPEC.md` (Stars), the records in its "Save and records". What differs from plan 1 § 3.6, or was decided on the way:

- **Fast is 190 / 225 / 285 months**, not 205 / 250 / 310: with those every city of the bot that finishes had it, `tall` and `offices` too. Now `tall` never has it on medium and `offices` in 3 cities of 5, and hurry is a choice.
- **Green is 400 grown trees**, planted ones too, and **Rich** 35 000 / 24 000 / 13 000 dollars left over a month at a tax of 9 % at most. So the two that pull hardest against each other are land for trees and land for work.
- **Safe takes only what is lost:** burnt to ruins or flooded. A fire in a station's cover, S5's normal month of a big city, costs no star. The count is 60 months.
- **A star that goes is told by one quiet line**, once a year at most for each; its row says why. No chip, no trouble, no sound.
- **They are the other side of the Next title card**, not a card of their own: a Metropolis works for the Capital and for stars at the same time, one tap apart. After the last project the goal line names the nearest star.
- **D11 as recommended:** on Hard a city the region helped wins neither Fast nor Rich.
- **Records v8** by kind of map and level, with the most stars held at once. Twelve cells do not hold seven titles on a phone, so a cell shows the best title, its time and the stars, and a tap on it the rest.
- **A flood alert, a message and a tall card** stand one under the other on an upright phone (S5 left it open): the card gives way and scrolls.

The bot, five seeds; month of Metropolis / Capital, minutes to the Capital, stars held at once at best:

| Profile | easy | medium | hard |
|---|---|---|---|
| `careful` | 174 / 228, 51 min, 2–3 | 209 / 269, 57 min, 2–3 | 260 / 343, 72 min, 2 |
| `stars` | 175 / 231, all five in month 257 | 211 / 275, all five in 324 | 260 / 360, all five in 395 |
| `across` | 177 / 233, 56 min | 205 / 268, 61 min | 264 / 345, 72 min |
| `tall` | 187 / 245, 49 min | 230 / 295, 58 min | 287 / 370, 69 min |
| `oneBank` | 178 / 233, 49 min | 217 / 280, 54 min | 274 / 339, 65 min (4 of 5) |
| `industry` | 181 / 238 | 218 / 285, 59 min | 277 / 381 |
| `offices` | 182 / 240 | 225 / 307, 64 min | 293 / 417 (4 of 5) |
| `tourism` | 176 / 231 | 209 / 277, 61 min | 266 / 360 |
| `noEarn` | 176 / 232 (+2 %) | 215 / 285 (+6 %) | 269 / 365 (+6 %) |
| `noFestival` | 201 / 265 (+16 %) | 233 / 301 (+12 %) | 279 / 356 (+4 %) |
| `highTax` | 178 / 239 (+5 %) | 212 / 286 (+6 %) | 297 / 379 (+10 %, 4 of 5) |
| `lowTax` | 210 / 275 | 261 / 400 | 379 / never (4 of 5 a Metropolis) |

| Target | Came out |
|---|---|
| `careful` wins 2–3 stars on medium | 2 or 3 at once, 1 or 2 of them on the day of the Capital |
| `stars` wins five 20–30 % later | 13 / 20 / 15 % after `careful`'s Capital, in every city; nobody else wins all five |
| the Capital on each kind of map (medium) | river 269, lakes 271, forest 265, plain 262, all cities; `stars` has all five in 5 / 4 / 5 / 5 cities of 5 |
| `careful` 57–63 minutes on medium, the shortest way 55 or more | 57; `oneBank` 54, one minute short, because the bot saves less in its first years and so builds a little less in between |
| easy : medium : hard about 0.85 : 1 : 1.25 | 0.85 : 1 : 1.28 to the Capital |

**The last numbers.**

- **The bot's reserve follows the town** ($5 a resident, $200 at least). F1's careful towns that stood still on hard were the bot's fault: it held back $1 500 in every town, also in a village that earns that in a year. After it `careful` is the Capital in 12 cities of 12 on hard. In two others a city still stands, `tall` (1 of 12) and `oneBank` (1 of 5): each has land and money, but the bot finds no lot for a home in its street plan on one bank and may not cross the river. The People card asks a player for homes there. So: the bot, not the game.
- **`HAPPY_TAX` 5 → 6** is the one rule number that changed. At 14 % tax the city was sooner than careful on medium and hard (−3 %, −6 %); now it is 5 to 10 % later on every level, and nothing moves for a city at 9 %. It still piles up $1.8 million on easy. That stays: it is the reward of the side it takes, and it has no use for it.
- **Left as it is:** `noEarn` loses 2 to 6 %, `noFestival` 4 % on hard. Another price or a bigger draw moves the hour of everybody with it; the harbour and the festival are worth having, not a must.
- **`lowTax` on hard** is no way to play it: 5 % tax leaves so little that a village waits up to 31 months for the money of the next thing (13 before; the smaller reserve lets it spend itself dry). The tax slider is the way out.
- **Waiting:** `careful` has nothing sensible to do for at most 0 / 2 / 4 / 3 / 4 months in a row (Village … Metropolis, medium), 0 / 1 / 3 / 4 / 3 on easy, 1 / 2 / 2 / 3 / 4 on hard.

**What stays, what moves, what changes in plan 1.**

- **Stays as written:** § 3.3 (nature, the flood announced, the tint, the kinds of map), the wishes of § 3.4, § 3.5 (fires), the stars and the records of § 3.6, § 5's list but for the two lines § 3.4 here answers.
- **Moves:** the titles' projects from S4 to T1 (they carry the new buildings, so they come early); the wishes from S4 to W1; the Capital from S6 to T1 (it is the end of the game now, not an extra).
- **Changes:** § 3.2's sharing (by places); the titles' table (§ 4.1 here replaces § 3.4's); the Capital (12 000, the City Hall and the three landmarks, in place of 6 000, an International Airport and three stars); the prices of the Arena and the airports; bankruptcy (§ 7.3 here replaces the last row of § 3.5's table of levels).

**Targets of plan 1 that are replaced.**

| Plan 1 | Replaced by |
|---|---|
| "Length aimed at: Metropolis in 30–45 real minutes" (§ 1) | Metropolis in 44–50 minutes, the Capital in 55–65, for the fastest profile at 3 s a build (T1 wide, H1 tall) |
| S4: "careful's money at Metropolis under $60k" | the money in hand at each title under 8 months of the balance (T1) |
| S4: "`sport` and `science` within ±15 %" | stays, and the same for the three landmarks (±8 %) |
| S5: "careful and slow never bankrupt; `reckless` bankrupt in 20–50 % on hard" | the same figures for rescues; no city ends (R1, S5) |
| S5: easy : medium : hard about 0.85 : 1 : 1.2 | 0.85 : 1 : 1.25 (measured here: 0.82 : 1 : 1.24) |
| S6: "`capital` reaches 6 000 in 1.6–2.2 × its Metropolis month" | the Capital (12 000) in 1.2–1.4 × the Metropolis month (T1) |
| S6: Fast star within 150 / 180 / 220 months | within 205 / 250 / 310 months (S6) |

**If the work stops early:** after R1 no game can be lost; after S2 two cities differ; after T1 the game is twice as long, has something to save for at every title, and has its end and its hour (the wide way); after H1 the same end can be reached tall. E1 makes three kinds of city, S3 four kinds of map. Each is whole without the next.

## 10. Decisions for the owner

Each with the answer this plan goes on with unless the owner says otherwise. D1, D3 and D9 of plan 1 are answered by the whole plan.

| # | Question | Recommended |
|---|---|---|
| D10 | Where is the hour: at Metropolis, or at the game's last title? | **At the last title.** Seven titles; Metropolis after about 45 minutes, the Capital after about an hour (57–61 in the bot, more with thinking). If the last title should be called Metropolis, the two names change places. |
| D11 | Is there still a way to lose? | **No.** The region's rescue on every level; Hard is slower and poorer, and a rescue there costs two years of newcomers and two stars. |
| D12 | Selling gives half back. Should it be all? | **Half, and all in the month it was built** (a wrong tap is free; a change of mind costs). Moving costs a fifth. |
| D13 | The Capital needs all three landmarks. Too much? | **Keep it.** The choice at Big City is which one comes 15 minutes before the others; the Capital gives the last 15 minutes a list to save for. The lighter answer is "the City Hall and two of three". |
| D14 | A second row of groups in the toolbar? | **No**: one scrolling row with Road and Bulldozer pinned (§ 6). To check with a child on a phone after T1. |
| D15 | The order: no dead ends first, then crowded services, then the new titles and buildings. | **Yes.** If more to buy should be seen first, T1 can go before S2, but its numbers were tried with the crowds on and would have to be tuned twice. |
