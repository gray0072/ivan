# City Builder — analysis of the game as it is (session 0)

> What the game is like to play today, with figures, ordered by how much each finding hurts the fun. The design that answers it is [plan-1.md](plan-1.md). Written before any rule was changed (the game of commit `5b2c750`); when the rules change, run the bot again instead of trusting these numbers.

## How it was measured

- **The bot** (`tools/bot.js`): plays whole cities in Node through the game's own functions, 22 profiles × 3 difficulties × 5 seeds = 330 cities, up to 480 months each (`node city-builder/tools/bot.js`, 75 s). A profile takes one side of a choice (no parks, no fire stations, factories among the homes, a 14 % tax …). The bot is a decent first-time player without lookahead: it lays a street grid, builds homes while the old ones fill, keeps jobs ahead, puts services where houses lack them. **What the bot cannot tell:** whether a screen is clear and whether a child enjoys it; its layout is one grid, so "the map holds N" figures are the grid's, not the game's limit.
- **Real minutes** are worked out from the bot's months and builds: a month is 10 s at ▶, a build 3 s (an assumption: a player who knows what to do). "▶" = the player lets the time run and stops it only when a month's builds take longer than the month; "⏸" = builds under pause, months at ▶▶▶.
- **By hand in Node** (`tools/sim-load.js`): single cases (a first street, a park with no road, the price of a month).
- **By eye** (`tools/stage-shots.js`, headless Chrome): the bot's city at each title on a desktop (EN), a phone in landscape (RU) and portrait (SV), 24 pictures, judged by `docs/game-ui.md`.
- **A what-if** (`bot.js --set / --eval`; the file `tools/whatif/arrivals.js` was the prototype of S1 and went when S1 was built): other numbers and one planned mechanic tried in the bot without touching the game.

## The table (medium, medians of 5 seeds; all three levels in `node city-builder/tools/bot.js`)

| Profile | Village | Town | City | Metropolis (month) | Real min ▶ / ⏸ | Builds | Money at Metropolis | + a month | 2 years later | Burnt | Bankrupt |
|---|---|---|---|---|---|---|---|---|---|---|---|
| careful (parks, shops, factories apart, schools, stations, tax 9 %) | 4 | 10 | 15 | 32 | 10 / 11 | 195 | $151k | $14k | $607k | 1.2 | 0 |
| greedy (homes as fast as money comes) | 2 | 5 | 10 | 13 | 14 / 14 | 270 | $20k | $14k | $680k | 2.2 | 0 |
| slow (one home a month) | 6 | 25 | 33 | 84 | 15 / 13 | 190 | $490k | $14k | $858k | 6 | 0 |
| noParks | 4 | 21 | 28 | 33 | 10 / 11 | 192 | $52k | $14k | $505k | 1.2 | 0 |
| noShopFx (no shop near homes) | 4 | 9 | 15 | 33 | 10 / 12 | 206 | $158k | $14k | $625k | 1.6 | 0 |
| shopsOnly (malls, no factory) | 4 | 10 | 16 | 35 | 11 / 12 | 217 | $119k | $13k | $535k | 0 | 0 |
| noFire (rebuilds what burns) | 4 | 11 | 16 | 33 | 11 / 12 | 205 | $164k | $14k | $639k | 6.6 | 0 |
| noRepair (no stations, never repairs) | 4 | 11 | 16 | 34 | 12 / 13 | 224 | $162k | $14k | $641k | 7.2 | 0 |
| riverside (at the water, no walls) | 4 | 10 | 16 | 33 | 10 / 11 | 193 | $144k | $14k | $609k | 1.4 | 0 (30 flooded) |
| highTax (14 %) | 5 | 21 | 28 | 33 | 11 / 12 | 208 | $112k | $23k | $851k | 1.6 | 0 |
| lowTax (5 %) | 4 | 9 | 14 | 31 | 10 / 11 | 195 | $67k | $7k | $291k | 2.4 | 0 |
| lowTaxBare (2 %, no parks, no shops) | 4 | 11 | 20 | 37 | 11 / 11 | 197 | $5k | $3k | $62k | 4 | 0 |
| squeeze (tax as high as growth allows) | 4 | 11 | 17 | 34 | 11 / 12 | 206 | $298k | $24k | $1 211k | 1.6 | 0 |
| upgrader (every upgrade, stadium, airport) | 4 | 11 | 15 | 32 | 9 / 10 | 181 | $97k | $13k | $441k | 0 | 0 |
| reckless (no reserve, services at once) | 2 | 5 | 11 | 14 | 14 / 14 | 276 | $15k | $14k | $673k | 0.2 | 0 |
| noSchool (houses stop at level 2) | 4 | 10 | 32 | 87 | 21 / 24 | 407 | $535k | $14k | $895k | 3 | 0 |
| mixed (factories among the homes) | 5 | 15 | 43 | 117 | 27 / 31 | 521 | $581k | $13k | $911k | 0.6 | 0 |
| sprawl (cottages only) | 2 | 6 | 22 | never (2 556) | — | 853 | — | — | — | 13.6 | 0 |

Easy and hard differ from medium by at most 5 months for every profile but `lowTaxBare` (hard: 60).

## Findings

1. **The game is over in about ten minutes, and then there is nothing.** Every sensible profile is a Metropolis in month 31–37: 5–6 minutes of game time at ▶, 10–12 real minutes with the 195 builds. A player who builds faster is there in month 13. The owner's aim is 30–60 minutes. After Metropolis the bot's city earns $14k a month and has $0.6M two years later; the dearest thing in the game costs $20k. *Found: the table, columns Metropolis, min, 2 years later.*

2. **There is one recipe, and playing is repeating it.** House, road and factory are 87 % of all builds (careful: 43 + 23 + 21 %). Every building but the stadium and the airport is in use by month 10–15 (minute 2–3); nothing new asks a new question after that. Twelve profiles that take different sides (no parks, no shop near homes, shops only, a 5 % or a 14 % tax, every upgrade, no fire stations) arrive within 5 months of the careful one: a choice that changes nothing is not a choice. The two that are slower (factories among homes 117, no school 87) are mistakes with a free fix, not alternatives. *Found: the table; shares from the bot's action counts over 5 seeds.*

3. **Money never matters.** On easy and medium there is not one month in which the careful bot wants to build and cannot pay (`$last` = 0); on hard the last such month is 14. A cottage pays its $100 back in 5 months, an apartment block in two weeks (a resident brings $4.86 a month at 9 %); upkeep is 5 % of the income in a metropolis ($1 463 of $27 994). Halving the taxes, raising upkeep 1.5–3× and halving the start money still gives Metropolis in month 34 on medium (what-if run): money is not what limits growth, so no price tuning alone fixes it. *Found: `$last`, the budget of the saved city in `d-late-budget.png`, `bot.js --set TAX_PER_RESIDENT=20,TAX_PER_WORKER=20 --eval …`.*

4. **Nothing threatens the player, and the three levels are one game.** 0 bankruptcies in 330 cities, the reckless and the never-repairing ones included. Fires and floods decide nothing: without fire stations the city is a Metropolis in the same month with *more* money ($164k against $151k: a station's upkeep costs more than the 6.6 buildings it saves); built at the river with no walls, 30 buildings are flooded and it is one month later. A fire comes once in 12 months whether the city has 10 buildings or 500. Easy, medium and hard: Metropolis in month 33 / 32 / 35. *Found: profiles noFire, noRepair, riverside, reckless; the three levels of careful.*

5. **A beginner's first street can be a dead city, and the game does not say why.** Six houses with a factory across the street: happiness 25, under the 30 it takes to move in — 0 residents after 24 months, in 5 seeds of 5. No banner, no sign over the houses; only a house's card shows "Factory smoke −25", and nothing says that nobody will come. Six houses with no jobs stop at 6 residents of 24. With the factory 8 tiles away or with one shop the same street is full in 4 months. A park that touches no road gives nothing and shows no sign either (the 🚧 sign and the card's warning skip parks on purpose, the rule does not). *Found: by hand in Node, 5 seeds each; P1's tap test saw the same on the page.*

6. **Happiness is one gate at 70, and everything above it is wasted.** Park +15, shop +10, school +10, fire station +5, low tax +3 a point: any 20 points do, and one park serves any number of houses for ever. So services are a checklist ticked once per neighbourhood (13 parks, 11 shops, 7 schools for 5 900 residents), the upgrades that add happiness (Big Park, Mall, University, Arena) and the stadium buy nothing — `upgrader` arrives in the same month 32 with less money — and the tax slider is free money: 14 % costs no time and brings 60 % more, and a city of apartment blocks can go to 20 % (happiness 57, nobody leaves below 20). *Found: profiles upgrader, highTax, squeeze, lateTax, noParks; the average happiness column (87–100 where 70 is enough).*

7. **The map does not matter.** A metropolis covers 27 % of the land; 66 % of the land is on the highway's side of the river, so no bridge is ever needed; water only does harm (18 % of the land is in a flood's reach and there is no reason to build there); forest (31 % of the land) is $20 a tile. Two maps play the same, so there is no reason to start a second city, and the records ("fewest months") are beaten by clicking faster. *Found: land% in the table; 20 maps counted in Node; `d-late-far.png`.*

8. **Building faster is the whole skill.** Each house fills by itself in 2–3 months however many there are, so growth is proportional to the number of houses placed: `greedy` (12 homes a month, no waiting) is 2.5× as fast as `careful`. The game rewards the mouse, not a decision. *Found: greedy against careful.*

9. **No goal between the titles, and little guidance on the screen.** A new city opens on an empty map with no first step and five locked tools (two of them two titles away); the next title's target is a bar without a number (the number is in a tooltip a phone never shows). Other breaks of `docs/game-ui.md` seen in the pictures: the budget's only decision, the tax slider, is the last line and under the fold on a phone in landscape; the house card on a phone opens with three lines of description and cuts the happiness list; the upgrade block describes in words what would be a now → after table; tap targets under 40 px (speed buttons 26–30 px, the slider 16 px); "Пожарная…" cut in the toolbar. *Found: `tools/stage-shots.js`, 24 pictures and its audit lines.*

10. **Speed (for the record; P1 fixed it while this was written).** Before P1 a month step cost houses × buildings: 28 ms in a new metropolis (96 houses), 62 ms two years later, 268 ms in a city of 644 cottages, in Node on a desktop. With P1's effect maps the same 330 cities play in 73 s instead of 315 in 188 s, with the same table to the last figure. *Found: timing `monthStep()` on the bot's saved cities; the bot's run time before and after merging `main`.*

## What a player does, minute by minute (medium)

| Minute at ▶ | A fast builder (careful) | A slow one (one home a month) |
|---|---|---|
| 1 | Village, 147 residents; the first street, a shop, a factory, a park: everything is new | 63 residents, 6 houses |
| 5 | City, 2 756 residents, $126k; 183 builds in five minutes, all of them the same block again | Town, 916 residents; school and fire station just opened |
| 15 | Metropolis since minute 5; $0.6M; nothing to build | Metropolis (3 260), $565k |
| 30 | — | — nothing to do but watch the money grow |

Nowhere before Metropolis does the player have to wait (the bot is idle in 0–3 % of the months): the trouble is not waiting but that every minute asks for the same three clicks, and after Metropolis there is nothing to wait *for*.

## What is good and stays

The look (the screenshots are a pleasure), houses that grow by themselves, the building card that explains a house's happiness line by line, the fire truck and the helicopter, the simple toolbar, a city that plays at 60 fps. The plan keeps all of it and changes what the player has to think about.

## Guesses, not measurements

- 3 s a build, and that a child is 2–3× slower than the bot: so "10–12 minutes" may be 20–25 for a first game.
- That a longer game is wanted at all comes from the owner's words (30–60 minutes), not from a test with players.
- The what-if run of the planned "newcomers" rule ([plan-1.md](plan-1.md) › S1) is a prototype in the bot, not the game: its months (Metropolis in month 151 on medium) are start values.
