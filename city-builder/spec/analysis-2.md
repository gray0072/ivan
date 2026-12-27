# City Builder: a second look, as a player sees it (2026-12-27)

Nothing in the repository was changed. Marks: **[S]** I saw it myself on the screen, **[B]** the bot measured it, **[O]** my opinion.
Pictures were taken into a temporary folder and are not kept in the repository; the names below are their file names.

## How I looked

- **By hand [S]:** one new city on a phone held upright (390 x 844, English, medium, a Lakes map), every step a tap or a drag on what the picture showed, from the menu to Town (4 years of game time, about 60 runs of `tools/cdp.js`, port 9349). The first steps again on a phone in landscape (740 x 360, Russian) and on a desktop (1366 x 800, Swedish).
- **The bot's cities by hand [S]:** `saveAt('careful', 'medium', 3, months)` as a Town (month 40), a City (100), a Big City (170, Swedish, 740 x 360), a Metropolis (245, played on to the Capital) and a Capital (300, Russian, 844 x 390). In each I opened the People, Next title and Budget cards, then let 4 to 25 months run and answered what the screen asked.
- **The bot [B]:** `node city-builder/tools/bot.js`, 58 profiles x 3 levels x 5 seeds; plus `--timeline`, `--buys`, `--trace greedy`. All figures below are medium, medians.
- **Not checked:** a finger scrolling the toolbar (my harness could not swipe it; I set the scroll position instead), sound, a real child. Between runs the page was loaded again, so pulses and banners of the moment of a reload were lost; I name only what I saw inside one run.

## 1. The first fifteen minutes

What happened in my own city, by the game's clock (a month is 10 s at ▶):

| Month | What I did or saw | What a newcomer thinks |
|---|---|---|
| 0 | Start screen: 3 languages, 3 levels, 5 maps, New City, sound, help: 15 buttons. Selected toggles and New City have the same orange. In landscape (740 x 360) New City is under the fold (y 515 of 360), `l02-menu-ru.png`. | "Which one starts the game?" |
| 0–1 | The three first steps work very well. A tap on a line picks the tool. Road, 4 houses, a shop: 50 seconds. `p06`, `p09`, `p12`. | Clear. This is the best part. |
| 1 | With the House tool every lot of the first street is yellow: "it does not grow" (`p09-houses4.png`). | "Did I do it wrong?" |
| 2 | Steps done, the chip goes. The screen says nothing more: 9 / 50, no goal, no hint (`p15-wait.png`). | "And now?" |
| 3–9 | I put a factory one tile from the road. The ghost was green and said only "$400 · Smoke would reach 4 houses". It did not work for 6 months (`p23`). Its card was clear ("Draw a road"). My one road tile joined diagonally: still no road, and nothing marks it (`p27`). | A child loses here: two mistakes, no warning before. |
| 10 | People card: "The residents are not happy: 47 of 100". Budget: "Happiness of every house 0". | False alarm, and a wrong reading. |
| 12 | **Village.** The dialog names 5 new tools, 1 level, 2 kinds of newcomers, the next title, a record: 9 lines (`p38`). | Too much. Nobody reads it. |
| 12 | A house burns in the same month. No station can be there yet (`p39`). The goal line says "School: the money is there!". | "The game punishes me for the title." |
| 13–16 | Rebuild all ($50): good. School from the goal line: two taps and ✔, the game picks the lot (`p51`): very good. First wish (smoke): tap, the factory's card, Move: good (`p55`, `p61`). | Clear and pleasant. |
| 25 | The new **school burnt down** (no station; a station costs $1 000 and $80 a month, the village earned $89 a month). In the same second: a ⚠ chip, a flood banner, the goal line "School: it does not work", a wish, 4 ☹ signs, a 👥 sign, and the flood card opened by itself (`p64-later.png`). | The moment to stop playing. |
| 26–40 | Wall with one button ($50): very good. Then 244 / 300 for 14 months. Every home full, houses of level 2 do not grow ("when the city has work for everyone"), no free lot beside a road. The screen showed it only as an orange "+4" and a banner of 2.6 s. | "Nothing happens." The second moment to stop. |
| 48 | **Town** after a factory and three more homes. 4 new tools and 5 levels (`p83`). Both projects of the City are affordable at once (`p85`). | "about 120 months" to the City on the card. |

- A newcomer who makes these mistakes is a Town after 8 minutes of game time; the bot is there in month 22, a City in month 66 (minute 11), and at minute 15 has 2 551 residents **[B]**. So the first fifteen minutes of a new player end between Town and City.
- **What comes when** (from `data/buildings.js`): Village 5 tools + 1 level, and fires, floods, wishes, the goal line; the crowds follow at about 200 residents. Town 4 tools + 5 levels. City 6 tools + 3 levels. Big City 5 levels. Metropolis 3 levels. So all 21 tools are open at the City (the bot: minute 11 of 58), and **no new tool comes after it** **[B: the months]**.
- **Tapping a house does not open its card [S].** Only a tap on the tile's diamond counts. I tapped five houses on their walls and roofs and nothing opened. Measured in the same city: 13 of 13 houses open at the tile's middle, 0 of 13 at 20 px above it (a house of level 2 is drawn 40 to 50 px high). In the Metropolis: 40 blocks and towers tapped in the middle of their picture: the right card 0 times, another building's 15 times, nothing 25 times.
- **Where a child stops [O]:** (1) the fires of the Village, (2) the stall before Town, (3) the long way from Town to City with one recipe, (4) a house that does not answer a tap.

## 2. Too much? What speaks at each stage

Counted on the phone held upright **[S]**. HUD: 10 controls at every stage (money, people, date, title, 4 speeds, faces, pause).

| Stage | Lines under the HUD and over the bar, at the worst moment | Signs on the map | Tools in the bar (locked) / in sight | Banners | Cards that opened by themselves |
|---|---|---|---|---|---|
| Hamlet, months 0–12 | steps chip (4 lines), legend (4 colours) | 0 | 6 (0) / 6 | 1 | 0 |
| Village, months 12–48 | ⚠ chip + banner + goal line + wish = 4 | 7 (4 ☹, 2 👥, 1 face) | 16 (4) / 6 | 10 or more | 3 |
| Town (bot's), 10 months | 4 alert lines (fire, flood, burnt, damaged) + banner = 5 | 1 | 20 (6) / 6 | 9 | 1 |
| City (bot's), 8 months | goal + wish + fire alert + banner = 4 | 0 | 19 (0) / 6 | 5 | 1 |
| Big City (bot's), 4 months | 2 alert lines + banner | 3 | 17 / 10 (landscape) | 5 | 1 |
| Metropolis (bot's), 25 months | wish + banner | 6 👥 standing | 15 / 6 | 8 | 2 |

- The People card grows from 8 lines (Village) to 17 (Metropolis: 14 parts of the newcomers).
- **Could go [O]:** the banners "A house grew into …" and "The firefighters put the fire out!" (more than half of all late banners; the map shows both); the line about the land in the steps chip; two of the legend's four colours; the newcomer lines of the title dialog.
- **Could wait [O]:** the tools of the next title in the bar. On a phone 4 to 6 of 16 to 20 places are locked ones, and at the Village the locked Harbour takes the place where Park was (`p37` against `p39`). Embankment, Plant trees and Beach until the player has a reason. The crowds until Town.
- **Too short [S]:** every banner stays 2.6 s whatever its length (`ui/hud.js`, line 91). "Hardly anybody moves in: there is no work. Build a shop or a factory." cannot be read by a child in that time, and it is the only place where a stall is told without opening a card.

## 3. The decisions

Bot, medium, month of Metropolis / of the Capital (careful: 204 / 266) **[B]**:

| The choice | The sides | Result |
|---|---|---|
| Stadium or University; Airport or Arena | sport 204 / 266, science 203 / 267 | **No choice.** The careful city buys all four before the titles; its card then says "one of these, you choose" with both ✔ (`bc-c-title.png`). In my town both were affordable in the month of Town. |
| Which landmark first | careful, zooFirst 205 / 267, towerFirst 206 / 268 | **An order, not a choice:** the Capital asks for all three. |
| Save for the project | noSave 204 / 264 | Decides nothing. |
| Tax | highTax (14 %) 206 / 265 with $596k at the end against $138k; lowTax (5 %) 262 / 402 | **14 % is always right:** one month, four times the money. |
| Festivals | noFestival 224 / 293, onlyFestivals 212 / 276 | Always right, and always the dearest: the careful city holds 2 fairs, 5 concerts, then **17 City Days**, one every 8 to 12 months. A button, not a decision. |
| Wishes | noWishes 216 / 280 | Worth 5 %. Pleasant, but the reward is $30 to $100 in a city with $370k. |
| Hall | noHall 211 / 272 | 3 %. I never built one in my game: nothing asked for it. |
| What the city lives on | industry 221 / 289, offices 223 / 302, tourism 209 / 276, noEarn 212 / 282, noOffice 204 / 268, noE1 212 / 283 | None is needed (4 %); offices decide nothing; a city of one kind is slower than a mix. |
| The land | nature 208 / 270, inland 204 / 266, planter 206 / 269, beach 214, embanked 216, riverside 217 | **Decides nothing.** The careful city builds 0 walls and 0 beaches and plants no tree. |
| The crowds | crowded (ignores them) 201 with $265k against 204 with $76k | Until Metropolis ignoring them is as fast and richer. |
| Every level at once | upgrader 249 | A trap. |
| Tall or wide | tall 224 / 292, oneBank 214 / 280, across 207 / 270; noTowers: Metropolis in 2 of 5 | **Real:** one of the two is needed. |
| Fire stations | noFire 235, 407 buildings burnt | Needed, not a choice. |
| Factories among homes; no parks; no shop near | mixed 233, noParks 217, noShopFx 220 | Real, small. |

What the player really chooses between, title by title **[O, from the table]**:

- **Hamlet, Village:** where the factory goes. That is the one real decision of the first minutes, and the game shows it well (the smoke on the ghost).
- **Town:** nothing that lasts. Stadium and University are both bought.
- **City, Big City:** tall or wide (a hospital or a bridge). The landmarks are an order.
- **Metropolis:** nothing. The projects stand; the player waits for residents.
- **Never noticed [S]:** the Village Hall (and with it the festivals), the Beach, Plant trees, the Embankment tool (the flood card builds the wall), the tax slider.
- **Never right:** building as fast as the money comes. `greedy` is a Town in month 268 (the median); the city I traced was still a Village with 900 residents after 25 years: it never had the $1 500 for the school, and 1 134 buildings burnt **[B]**. That is how a child plays.

## 4. The last twenty minutes

- **By the bot [B]:** Metropolis in month 204, the Capital in 266: 62 months, about 14 minutes with the builds. What it buys there (seed 3): City Hall, Office Tower, Skyscraper, International Airport, 7 City Days, and **19 times the same level, High-Tech Plant**.
- **By hand [S]:** I took the bot's Metropolis at month 245. All four projects of the Capital stood; 12 649 of 14 500 residents; 3 071 free places in homes; $183k and +$18k a month. In 27 months to the Capital I made **two taps**: one City Day and one "Rebuild all". The money grew to $690k. Nothing on the screen asked for it. The only hint was a line of the People card: "Would bring more people: International Airport +8".
- **So [O]:** no, it is not interesting. Nothing new opens (3 levels at Metropolis, no tool since the City), the one limit is the newcomers a month, and the player's two levers are a festival every 8 months and levels he must find building by building behind the towers. The city itself is a pleasure to look at (`mt-f-end.png`), and the end panel is good (`mt-k-capital-2.png`).
- After the Capital there is no aim at all: the title card says so, and the money goes on growing ($436k to $562k in 5 months).

## 5. What is wrong

Each with its picture and the steps.

1. **A tap on a building's picture misses [S].** `p32-house-card.png`, `mt-f-end.png`. Steps: let houses grow to level 2, tap the middle of one. Nothing opens; in a dense city another building's card opens.
2. **The ghost does not say that a road is missing [S].** `d06-factory-far.png`, `p23-wait.png`. Steps: Factory tool, point at open land: green ghost, "$400". Built there it never works.
3. **A road that is not joined looks like any other [S].** `p27-wait.png`, `p56-plan-g.png`. Steps: one road tile corner to corner with the road's end; or a street begun behind the shop.
4. **A fire in the month of the first title, before a station can exist; then the title's project burns [S].** `p39-village.png`, `p64-later.png`. No month of grace in `monthDisasters()`.
5. **"Happiness of every house 0" [S].** `p30-budget.png`. It means "no change at 9 %". It reads as "nobody is happy". The same in Russian ("Счастье каждого дома 0") and Swedish ("Glädje i varje hus 0").
6. **"Hardly anybody moves in: there is no work" beside "Free jobs 27" [S].** `p29-people.png`. Steps: join a factory to the road at a month's end and open the People card.
7. **"saving for it" beside "The money is there: tap to build." [S].** `p50-titlecard.png`.
8. **"about 120 months" to the City [S, B].** `p85-choose.png`. The bot needs 44. The figure does not count that the newcomers grow.
9. **The start screen in landscape hides New City [S].** `l02-menu-ru.png`, 740 x 360.
10. **A banner over the ✔ button [S].** `p51-school-ghost.png`.
11. **Russian, landscape: "Международный +16" [S].** `cp-b-people.png`. "аэропорт" is cut off in the two columns of the People card.
12. **The bar at the Village: a locked Harbour stands where Park was [S].** `p37-houses.png`, `p39-village.png`. The spec says no tool moves.
13. **"one of these, you choose" with both built [S].** `bc-c-title.png`.
14. **The toolbar is see-through over towers [S].** `mt-h-hall-card.png`, `cp-b-people.png`: labels on windows, a wish face on the Road button.
15. **A house that waits for work has no button [S].** `p79-house-card.png`: "It will grow when the city has work for everyone." The card also covers the house it is about.
16. **The wish for a park does not show the lot [S].** `p71-wish-park-g.png`, `p73-bar.png`. I put the park beside the faces; 2 of 6 still lacked one and the wish was not granted.
17. **The project's ghost hides behind the blocks in front, and ✖ of the ✔ / ✖ bar is almost invisible over forest [S].** `tn-10-stadium-ghost.png`.
18. **Small texts [S]:** "Rebuild them … Rebuild all: 1" for one building; "Next: Town, with 300 residents and this: School."; "And this:"; "+50 %" as the Bulldozer's price; Swedish says "Nya invånare" in the budget and "Nyinflyttade" on the People card; "covers 2 of 3" on the card and "Buildings it would protect: 3" on its ghost.
19. **Every lot of the first street is "it does not grow" [S, O].** `p09-houses4.png`. True, and the wrong first word to a beginner.

`node tools/i18n-check.js city-builder`: 345 texts, all translated. The Russian and Swedish I read on the screens are good.

## 6. Do next

In the order of what they bring to the player.

1. **A tap takes the building whose picture is under the finger** (the front one first). *Medium.* Without it the cards, the levels and the late game cannot be reached on a phone.
2. **No fire the player cannot answer.** Fires from Town on, or a year of grace after the Village and never the title's project in its first year; a first station a village can keep. *Small.*
3. **Say a mistake before it is made:** "No road here: it will not work" on the ghost, in orange; a 🚧 on a road piece that is not joined. *Small.*
4. **A stall stays on the screen until it ends:** one chip for "Every home is full", "Houses wait for work", "No free lot by a road", with its tool. A banner stays as long as its words need. *Small.*
5. **Less at once in the first ten minutes.** The Village opens School, Hall and Big Park; the fire station comes with the fires, the wall only in the flood's card, the crowds from Town. No locked tools in a phone's bar. The title dialog: what is new and Continue. *Medium.*
6. **Take away what decides nothing:** Beach, Plant trees and the Embankment tool leave the bar (the land's bonus and the flood card stay). 21 tools become 18. Drop the banners the map already shows. *Small to medium.*
7. **Make the pairs real, or stop calling them a choice.** Stadium or University, Airport or Arena: one of the two for good, with different cities after it; or say "build them both". *Medium.*
8. **Give the last stretch an aim and the money a use.** The Capital asks for something the player builds during it (a government quarter in parts, so many towers, a happiness), one new tool at Big City and at Metropolis, and a card "what you can upgrade now". *Large.*
9. **The two buttons that are always right:** a 14 % tax (make it cost, or hide the slider until Town) and the festival (the dearest every 8 months: let the kinds differ in what they give, not only in how much). *Small, numbers.*
10. **The small faults** 5 to 18 above. *Small.*

**Must stay as it is [S]:** the look of the city at every size; the three first steps and their taps; the factory's ghost with the smoke on the houses; the House tool's tint (but a kinder first word); the house card with its parts; the wish chip and where its tap leads; the goal line and the Next title card with "saved · the rest in N months"; the way-out cards (Rebuild all, the wall with one button, time standing still); announced floods; Move; one card at a time; the end panel of the Capital.

## Guesses, not measurements

- That a child stops at the four places named: nobody watched a child.
- The minutes of a newcomer: my own game, with my mistakes, on one map.
- That fewer tools are better: the bot shows only that three of them are never used by its best city.
