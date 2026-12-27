# City Builder — plan 3: a tap that hits, a calm start, a last stretch worth playing

> **Status:** written after [the second look](analysis-2.md) at the game as sessions R1–S5 of [plan 2](plan-2.md) left it. Built: U2, G2 (with its pictures, A3). § 4 is designed in [plan-3-last-stretch.md](plan-3-last-stretch.md) (session D3, tried in the bot), which replaces its list. In work: G3, the last session of this plan.

Read [analysis-2.md](analysis-2.md) first: its § 5 numbers the faults (F1–F19 here), its § 6 the changes. As in the plans before, every number is a **start value**: the session tunes it with the bot. The owner's notes 1 stay above everything: enough to buy for the whole game, about an hour in the shortest successful play, no fatal mistake.

## 1. What is wrong, in one page

- **A tap on a building's picture misses.** Only the diamond of its tile counts. In a Metropolis 0 of 40 taps on the middle of a building opened its card. No check saw it, because every check taps the tile.
- **The Village is too much at once.** Five tools, a level, two kinds of newcomers, fires, floods, wishes and the goal line come in one month. A fire can come before a station can exist, and it can burn the school the title asks for.
- **A mistake is told too late.** The ghost of a factory without a road is green.
- **A stall is told for 2.6 seconds.** Then the screen is silent.
- **Choices that are none.** Stadium or University and Airport or Arena: a careful city buys both. A 14 % tax and the dearest festival are always right.
- **The last twenty minutes ask for nothing.** No new tool after the City; the projects stand before the residents come; 27 months took two taps.

## 2. The decisions taken

The owner can turn each of them round.

| # | Question | Taken |
|---|---|---|
| D16 | The second look would take Beach, Plant trees and Embankment out of the bar, because the best city never uses them. | **They stay.** The owner likes many buildings, and a player builds them for the look. They come later and stand at the end of their part of the bar. |
| D17 | When do fires and floods begin? | **With the Town**, after some months of grace, together with the fire station and the embankment. A village has none. |
| D18 | Stadium or University, Airport or Arena: one for good, or both? | **Both can be built, but not for the same reason:** G2 gives each side something the other one does not have, and the title counts the first. If the bot still buys both before every title, the card stops saying "one of these". |
| D19 | What fills the last stretch? | **A great project in parts** that uses the money and needs decisions on the way, and one new tool each at Big City and Metropolis. The hour stays an hour. |

## 3. Session U2: what a newcomer sees

### 3.1 A tap takes what is under the finger
- With no tool in the hand, a tap opens the card of the building **whose picture** is under the finger, the front one first; only where no picture is, the tile counts. The picture means its painted pixels or a close outline, not the square around it: a tap on the grass beside a tower must not open the tower.
- A small building between towers stays reachable: its own visible part opens it.
- The signs over a building (☹, 👥, 🔥, a wish's face) belong to it: a tap on a sign opens what the sign is about.
- With the Bulldozer the same building is meant as with an empty hand, and it is marked before it goes. The tools that build keep the tile.
- Moving a mouse over the map marks the building a click would open.
- The check taps the **middle of the visible picture** of buildings in a Village, a City and a Metropolis, on a phone and a desktop size: at least 95 % open the right card; taps on empty ground beside them open nothing.

### 3.2 A calm start
- Fires, floods, the fire station and the embankment begin with the Town (D17), after a grace of about six months; the title says it in one line. A project a title asks for does not burn within a year of being built.
- The Village opens the School, the Hall and the Big Park. The signs and rules of crowded services begin with the Town.
- On a phone held upright no locked tool stands in the bar. What the next title opens is on its card. No tool moves when another one opens.
- The title's window: its picture, what is new, Continue. The rest is on the cards that already have it.
- The House tool's first word is kind: a lot without a park or a shop near is not "it does not grow" in the first street; it says what would help.

### 3.3 A mistake is said before it is made
- A ghost that would have no road to the highway is orange and says so: "No road here: it will not work". It can still be built.
- A piece of road that is not joined to the highway carries a sign until it is.

### 3.4 A stall stays on the screen
- One quiet chip while newcomers find no home, homes find no work, or no free lot has a road; a tap gives the tool that helps. It goes when the stall ends. It is the same place as the goal line and the wish: never one line more than now.
- A message stays as long as its words need: about 1.5 s and 0.35 s a word, between 2.6 and 8 s. Two messages follow each other. Messages the map shows by itself ("a house grew", "the fire is out") go.

### 3.5 The small faults
F5–F19 of the second look, each repaired or answered with a reason.

**Targets.** The bot's months stay within ±3 % of the game before (with the grace a little sooner is allowed). At the first title of a new city no more than two lines speak at once on a phone. All checks of plan 2 stay ok, among them the speed on a phone.

#### As built (U2)

The rules with their numbers are in `SPEC.md` (Screens, Controls, A stall, Disasters). What was decided on the way:

- **The tap** (`render/pick.js`): signs first, then the painted pixels from the front to the back, then the tile. The pixels are those of the small picture the overview keeps for every look, so no picture has to be there and a question costs less than 0.1 ms. A tree in front hides a building as a building does. `tools/tap-check.js` paints the city once more by itself and taps with real touches and clicks: before, 70 of 250 taps on a building opened the right card (a City on a phone: 4 of 42) and no sign did; now all of them do.
- **The Bulldozer with a finger** marks first and takes with the second tap or ✔. With a mouse the mark is already there, so one click takes it. Roads and trees go at once: nothing is lost with them.
- **The Village opens two tools** (School, Village Hall) and the Big Park. Fire Station, Embankment and Plant trees come with the Town, the Beach with the City, beside the Hotel it earns for. The parts of the bar are the titles now, not the subjects: only so does no tool ever move.
- **Six months of grace, twelve months of safety** for what the next title asks for (`DISASTER_GRACE`, `PROJECT_SAFE`). An old Village keeps its station and its walls; its fire ends as before; a flood that was announced to it does not come.
- **The title's window** lost its figures and its record too: what it took and the best time are on the start screen and at the Capital. The Metropolis's keeps S6's five stars, with one line on where to see them.
- **The stall's line** waits for two month ends (`STALL_MONTHS`), so it never blinks in a city that is built well: the `careful` bot never sees it, `slow` for 3 or 4 months of 200, `greedy` for more than half of its time ("Residents without work"). It stands in the goal's place. Only a project that is paid for keeps its own line beside it, and then the wish waits. A city with no free lot by a road for its work is told so, and the line gives the road.
- **Messages** wait for each other, three at most; what answers the player's own tap does not wait. Twelve messages are gone, because the map or a chip shows the same.
- **"About 120 months"** (F8): the newcomers grow with the city, so the Next title card counts with 0.3 more of them every month from the Town on (`DRAW_GROWS`, fitted to the bot's cities: the estimate is 0.95 to 1.08 of what it took, 1.13 to 1.19 without it).
- **The bot:** `careful` reaches the titles at months 5, 22, 64, 129, 205, 268 on medium (before, with S6's rules, 5, 23, 66, 131, 209, 269), on hard a few months sooner by the grace. `greedy` moves by more than 3 % both ways: it is stuck for years in both games and one fire decides when it gets free.

## 4. Session G2: real choices and the last stretch

After S6 and U2. **The design is [plan-3-last-stretch.md](plan-3-last-stretch.md)**: where the list below differs from it, the design wins.

- **An aim for the last stretch.** At Metropolis a great project opens that is built **in parts** on one big place, each part with a price, a need the city must meet, and a look of its own on the map (for example a World Fair: grounds, pavilions, a landmark wheel). The parts are the player's to choose in any order and each gives something at once. The Capital asks for some of them, not all.
- **One new tool at Big City and one at Metropolis.** Each must bring a decision, as in plan 2 § 2. To be tried in the bot first; candidates: a **tram line** (homes along it need fewer services near; it takes the road's place in the street), a **power of the city** choice (a wind park wants open land, a power plant smokes).
- **What can be upgraded now.** From the City on one card lists the buildings whose next level is open and paid for, by what they would bring, each with "show me". A player should not have to find the 19th factory behind the towers.
- **The pairs.** Stadium and University, Airport and Arena each open something of their own (a kind of festival, a level, a kind of newcomer), so that the first one shapes the next fifteen minutes.
- **The tax costs something.** A tax over about 11 % keeps newcomers away in a way the player sees; the best rate depends on the city, not 14 % always.
- **Festivals differ in kind.** One brings newcomers, one money, one happiness for a hard year; the dearest is not always the best.

**Targets.** Careful on medium: the Capital after 57–63 minutes, no ten minutes with more than 30 % idle months, money in hand under 8 months of the balance at every title and at the end. `sport` and `science` 3–10 % apart from a city that builds both early. `highTax` not better than careful. A profile for each side of every new choice, none more than 10 % from the others.
