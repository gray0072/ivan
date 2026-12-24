# Playtest of chapter 6 (session 16h)

How it was played: real taps through `tools/cdp.js` (headless Chrome, touch), with the one tap model of session 15a and the child's script of session 14h ([playtest-ch5.md](playtest-ch5.md)): it taps the goal line, then the first green button of each window (else its default button, else ✕), the green button or OK of each pop-up, the first skill of a new level, the variant the goal line glows in a Nest's Evolution (else the first one), Auto battle in a battle, the path's end on the map when the goal line drew a path (the second tap), a new refusal toast's button once; when nothing is left it ends the day. A molecule is built with the "all" buttons. No cheat was used: every game went from the Earth screen ("Play chapter 6", the kingdom, Medium, Start, chapters 1–5 passed) to the result, and after a pass through the finale. The script is the session's own (not in the repo); its logs and PNGs are in the session folder `p16play/` (`warm/`, `warm2/`, `warm3/`, `flora/`, `sea/`, `sea2/`).

- **The Mammals** at 873 × 393 in English, three games (each on its own random map): the first before any fix (**not passed**, life in no biome on day 51), the second after the first fixes (**not passed**, 1 of 3 biomes), the third after the rest (**passed**, 3 biomes — the Lake Forest, the Rainforest and the Savanna — on day 51, then the finale).
- **Flora** at 740 × 360 in English (the hardest kingdom of the 16g bot on Medium, good 63 %): **not passed**, 2 of 3 biomes (the capital and the Savanna) on day 51; it was played after the Mammals' fixes, and two more fixes came from it (below).
- **The Sea Dwellers** at 873 × 393 in English (their only nitrogen is the Whale Pump), two games: the first ran partly on the code before the last fixes, the second on the final code; both **not passed**, 2 of 3 biomes on day 51 (below).

Besides, a set scene by real taps for what 15a–15d changed (`SHOTS_PART=p16`, EN RU SV at 873 × 393 and 740 × 360): the meeting of two Leaders, the colonies' names, the fight card's strength bars, the land bridge after the sea falls, the Lookout.

## What works

- The Earth screen → chapter 6's card (six kingdoms in one row, the Mammals' trait line, the legacy of chapter 5) → the kingdom and Medium → Start; the mentor's welcome ("Welcome back! The mammals take the empty world. At Messel in Germany a lake kept a horse with her foal inside.").
- The first steps of the goal line, each from its own tap: the Temperature chip (its card with the three steps, 27 °C → 9 °C and the CO₂) → the Lake Mud → the Gene Vault → the 🧊 on a creature card → the settlers → the first colony. The Sea Dwellers go to the Whale Pump instead of the Lake Mud (days 2–3).
- The warnings come in time and each has its button: the Great Cooling a week before ("In 7 days the Earth cools and ice covers Antarctica", Threat map), the half-way count ("life would stay in only 0 of 3 biomes", Will survive), the eve of each step, the capital's 🧊 count six days before the end ("Your capital counts only if 8 creatures that stand 🧊 guard it", Open the colony), the warm blood's first night ("Warm blood burns Sugar every night", Show the way).
- **The pulse windows**: the Great Cooling (day 30: the Amber Forest ❄, the Savanna and the Prairie ☀, Antarctica under the ice), the sea falls (day 44: "Now you can walk to America", the Shallow Shelf land, the Coastal Sea ❄), the Ice Age (day 51) with "At the coldest time of the last ice age the ice over Sweden was about 3 km".
- **The result** of the Mammals' third game: "Chapter passed! Your life reached 3 biomes!" with the three biomes' cards, the stars' lines and the chain "Why the ice came"; its first button is "🌍 Continue: Life on the whole Earth" (`warm3/warm3-104-result.png`).
- **The finale** by taps: the thaw, the globe, the path of life and the last atlas card each went on with Next; part 5's buttons: the Atlas of Life and its ✕ back to part 5, Replay a chapter → chapter 3's start card and its ✕ back to part 5, the Earth screen ("The Earth: the path of life — Complete", "The campaign is complete …", "🌍 Life on the whole Earth" first) (`warm3/warm3-111-finale-5.png`, `warm3-115-finale-earth.png`).
- **The 15a–15d changes in chapter 6** (`p16-*`, below).

## What stopped the child, and what was fixed

- **The Mammals' first site behind a guard they never beat (game 1, days 2–28).** The goal line planned the Rainforest (the nearest site of the cheapest settlers: Purgatorius, who stand the end there) behind two megatheria. One costly fight with the Savanna's hipparions on the way, then "The guard of the site is strong: more settlers hatch on day 8 … 15 … 22", with 75 Purgatorius at the end: a megatherium has 72 hp and Defence 13, a Purgatorius 5 hp and Attack 3, and the guard grew to 9 by week 7 (0 wins of 3 at any time). The Steppe's musk oxen, beaten 3 times of 3 from day 1, stood 4 tiles further. Now (chapter 6) a site whose guard beats the Leader's army more often than not comes after the other sites of its tier (`homePlan`, +60 to its score), and the Lake Forest's own sites are not planned (the capital counts for that biome already). On the first game's map the line now plans the Steppe.
- **"Found the colony here" for 21 days with the site's card refusing (game 1, days 29–50).** On the eve of the Great Cooling the Savanna's card offered 8 Purgatorius (the weakest that could live there that day) and left at 0 the 14 lemmings ☀ the goal line had hired for it; Sugar was short by 2 (warm blood had eaten it), so the child pressed End day. The next day the Savanna was dry, the card still held the old pick ("Purgatorius cannot live in the Savanna: it needs ☀") and showed no way out — to the end. Now (1) the card's pick is made again when the site's conditions change (`settleBlock`'s key has the conditions); (2) its first offer takes first the creatures that live through the pulses still to come in that biome (`lastsAt`, `minSettlers`: here the lemmings ☀); (3) the goal line at a site whose card is short of Sugar says it: "Found the colony here — Needs 10 🍬: short of 2 🍬." (`canSettle` with the card's own first offer).
- **The capital's 🧊 garrison was never asked for (games 1 and 2).** The step comes after the first colony in `TUTORIAL_CH6`, and the line stood at the colony to the end (game 1: "Your capital counts only if 8 creatures that stand 🧊 guard it, and it has 0" on day 45, 0 at the end). Now in chapter 6 the capital comes first in the last week, and while the line waits (for the week's settlers, or for the sea to fall) it offers the capital meanwhile: "Settlers hatch on day 8. Meanwhile: Put 8 creatures that stand 🧊 into the capital's garrison: 0 of 8".
- **"Put 8 creatures that stand 🧊 into the capital's garrison: 1 of 8" for 37 days (game 2, days 13–50).** The town window it opened had no button for the step, and the Nest's hires went into the army of the second Leader standing at home (34 Purgatorius that stand 🧊), while the town said "short of 1 🍬" to hire more. Now a Leader at home — the selected one or the other — gives the creatures in one tap (14h's `give5`, as chapter 5's capital step).
- **"Build the Leader Incubator" and "Hatch the second Leader" for 6 days each (games 2 and 3, all kingdoms).** The Plant Meadow makes 4 Sugar a day, and warm blood eats 1–2 every night (the Sea Dwellers' ringed seals too), so 20 Sugar take a week; the goal line said only "Build the Leader Incubator" and the town window had End day in grey. Now the line says it: "Build the Leader Incubator: two Leaders settle two biomes at once — Needs 20 🍬 60 C: short of 13 🍬." (the same for the hatch), and the next days count down (13, 10, 6, 2).
- **Flora: "Hire more settlers: the guard of the site is strong" for 22 days (days 17–39).** After the Savanna (day 9) and the capital, every land site's guard beat Flora's plants 3 times of 3 and grew every week (the Rainforest's megatheria 4 → 7); the 16g bot wins Flora's Medium with the Shallow Shelf, which the falling sea makes land on day 44 (its herring die, the musk oxen that come with pulse 2 are `notFor` Flora). The line never pointed there: its plan read the Shelf's conditions from the chapter's start (water, then land) and found no settler for both. Now the plan reads the conditions from now on (`condAll` starts at the current pulse: after day 44 the Shelf is land and is planned like any land site), and before the sea falls a guard never beaten says where the way is: "The guard of the site is too strong. On day 44 the sea falls and the Shallow Shelf becomes land: settle it then" (its button the threat card's step 2; meanwhile the capital, as above).
- **Flora's line took the capital's garrison as settlers (days 40–43).** For the Steppe it swapped the capital's 8 peat mosses ☀ that stand 🧊 into the army ("Take the settlers into the Leader's army"), then asked for 8 creatures that stand 🧊 at home again, and the capital did not count at the end. Now, where the capital counts at the end (chapters 5 and 6), the swap and the plan's count leave in the garrison the creatures the capital needs (`capKeep`).

## The days

| Step | Mammals, game 1 (873 × 393) | Mammals, game 3 (873 × 393) | Flora (740 × 360) |
|---|---|---|---|
| The Temperature chip, the Lake Mud, the Gene Vault | day 1 | day 1 | days 1–2 (Peat moss ☀ opened on day 2) |
| The first colony | — (the Rainforest's guard never beaten; the Savanna's card refused, above) | day 2 (the Rainforest, after a costly fight with two megatheria) | day 9 (the Savanna) |
| The Leader Incubator, the second Leader | day 4, day 13 (idle at home to the end) | days 3–7, days 8–13 (Sugar) | days 10–11, days 12–14 |
| The capital's 8 🧊 | never (0 at the end) | day 13 | day 15 (then taken as settlers on day 42, fixed) |
| The second biome | — | day 32 (the Savanna, after the Great Cooling: the card's Sugar on days 30–31) | — (the guards; fixed: the Shelf from day 44) |
| The Great Cooling, the sea falls | days 30, 44 | days 30, 44 | days 30, 44 |
| The result | day 51: not passed, no biome | day 51: passed ★, 3 biomes, the finale | day 51: not passed, 2 of 3 biomes |

The second Mammals game (after the first two fixes): the Rainforest's colony on day 2, then the Incubator and the second Leader (days 2–13), then 37 days at the capital's step (fixed, above): not passed, 1 of 3 biomes.

## The Sea Dwellers

Two games on Medium at 873 × 393 (`sea/`, `sea2/`; the first game loaded the code a few minutes before the last goal-line edit — `capKeep`, `condAll`, the Shelf —, the second ran on the final code). Both went the same way, and both ended **not passed, 2 of 3 biomes** (the capital and a Coastal Sea colony):

| Step | Sea Dwellers, game 2 (final code) |
|---|---|
| The Temperature chip, the Whale Pump in the Polar Sea | days 1–3 |
| The first colony (the Coastal Sea) | day 7 (day 6: "Found the colony here — Needs 10 🍬: short of 2 🍬.") |
| The Leader Incubator, the second Leader | days 8–12, days 13–18 (Sugar, counted down on the goal line) |
| The capital's 8 🧊 (ringed seals) | days 19–28 (the Nest's hires, one or two a day) |
| The third biome | never: "Get 9 settlers for the Polar Sea: Antarctic icefish" days 29–36, then "The guard of the site is too strong. On day 44 the sea falls and the Shallow Shelf becomes land: settle it then" days 37–43, then "Hire more settlers: the guard of the site is strong" days 45–51 |
| The result | day 51: not passed, 2 of 3 biomes |

What it showed:
- The new lines worked as meant: the Sugar shortages were named with their count-down, the capital's 🧊 step came meanwhile and was done before the Great Cooling, the Shelf pointer came when the Polar Sea's guard was never beaten.
- **After the sea fell the line did not go to the Shelf.** The Shelf was a real way (its free site siteB1: ringed seals ◌ live there at the end; its walrus guard beaten 3 of 3 by day 51), but the plan, reading the conditions from now on, chose the Coastal Sea's other site (water and cold now) for herring, behind 9 walruses. The child hired herring 1–3 a day (Sugar) for 7 days, and the army beat the guard 3 of 3 only on day 51 (44 herring). The Sea Dwellers need their third biome about a week earlier; left (below).
- In the first game the capital's 🧊 count fell from 7 of 8 to 0 of 8 on day 33, after the line's "Take the settlers into the Leader's army: Atlantic herring" took the ringed seals into the army (the strength label on the map changed from "stronger" to "very weak" the same day); they came back on day 43. That game ran on the code before `capKeep`, and in the second game the garrison kept its 8 seals to the end.
- In the town window the goal's button "Open" sometimes only opens the same window again (a step whose way is the town itself, e.g. the capital's 🧊 step with the Nest empty): the child tapped it three times, then End day. Left (below).

## The 15a–15d changes in chapter 6 (`SHOTS_PART=p16`)

A set scene on chapter 6's map with the Mammals, each step by real taps (`tools/shots.js`, `SHOTS_PART=p16`), in English, Russian and Swedish at 873 × 393 and 740 × 360 (54 shots in `p16play/p16/`). Every check passed (no ERROR line):

- **The meeting of two Leaders**: the first tap on the other Leader beside shows the chip with Select, the second opens "Bristle meets Tusk" with both armies and their molecules (`p16-meet-chip-*`, `p16-meet-*`).
- **The colonies' names** are drawn under the domes at the default zoom (`p16-names-*`).
- **The fight card** opened by the second tap beside a guard (Glycerol's amber ants): the Leader's army in a row with the strength bars, and the offer to join for Sugar since the army is much stronger (`p16-fight-*`).
- **The land bridge**: before the sea falls a tap on the Prairie draws no path; after pulse 2 the Shallow Shelf is dry land, the first tap draws the path and the second walks the Leader over it (`p16-bridge-before-*`, `p16-bridge-path-*`, `p16-bridge-*`).
- **The Lookout** (the dawn redwood): the first tap shows its chip and opens no window, the second walks onto it, and the fog lifts round it (`p16-lookout-chip-*`, `p16-lookout-*`).

## Questions for the owner

Left by 16g (`docs/balance.md` › Session 16g); the numbers were not changed in this session.

1. **A lower Hard guard multiplier for chapter 6?** Hard was not played by taps. What Medium showed: the guards that matter grow every week faster than the cheap settlers (the Rainforest's megatheria 2 → 9 by week 7 against up to 75 Purgatorius; 4 → 7 against Flora's plants), so a child either wins the first fight in week 1 or never; Hard's × 1.2 on top makes the cliff steeper. The goal line now steers round such guards (the Steppe, the Shelf), which may be enough for Medium; for Hard a lower multiplier in chapter 6 (or a slower weekly growth of the middle guards) is the owner's call.
2. **The Mammals' base forms all stand 🧊, so the blind profiles win like good.** Seen in every Mammals game: the capital's 8 🧊 were base Purgatorius bought for 1 💪 1 🍬 each (game 3: done on day 13, with no Evolution); the Evolution was opened only for the Savanna's ☀. The lesson "warm blood is the ticket into the cold" comes across, but the 🧊 goal costs the Mammals nothing. Options: keep it (the kingdom's point), or let only the dev forms (the lemming, the wolf, the mammoth) stand 🧊 and the base forms ❄.
3. **The fat blueprint is far east behind 5 cave bears and is never assembled.** In four games no Leader went east of the Steppe and fat was never assembled; the goal line never names it. Meanwhile warm blood ate 1–2 Sugar every night, and Sugar was the bottleneck of every game (the Incubator and the second Leader a week each, the settlement's 10 🍬 short twice). Fat would help exactly there, but it is out of a child's reach: a nearer, weaker guard, or a goal-line step for it, is the owner's call.
4. **The Microworld's 🧊 form is a base form.** Not played by taps in this session. As with the Mammals, a base form that stands 🧊 makes the capital's 🧊 garrison free for that kingdom (16g: the Microworld's bigGarrison and lateDark both 88 % on Medium).
5. **Sugar for the warm-blooded** (new, from these games): the Mammals' Plant Meadow (+4 a day) against their warm blood (1–2 a night, more with every hire) leaves 2–3 Sugar a day for everything else; the Sea Dwellers the same with their ringed seals. A child waits a week for each 20-Sugar step. Whether the warm food (`WARM_FOOD`) or the Meadow's first level should change is a balance question.

## Left

- **Balance** (not changed here): the strong middle guards' weekly growth (question 1), the Mammals' cheap 🧊 (question 2), fat out of reach (question 3), Sugar for the warm-blooded (question 5); Flora's Medium was not played again after its two fixes (in Node the line plans the Shelf's free site after day 44).
- **The second Leader** hatches at home with no army and the goal line has no work for it except the capital's garrison (in game 1 it stood at home from day 13 to the end).
- **The Nest's hire goes into the visiting Leader's army** when a Leader stands in the capital, also when the goal line asks for the garrison; the capital's step now takes them from that Leader, but the town's own "Hire" still fills the army first.
- **The Sea Dwellers' third biome** comes too late (above): after the sea falls the plan prefers the Coastal Sea's herring site to the Shelf's seals, and Sugar limits the herring to 1–3 a day; whether the plan or the balance should change is open.
- **The town's goal button "Open"** that only opens the same town window again (a step whose way is the town itself): it should say what to do (often End day) or not be shown.
- Only English was played with taps; Russian and Swedish were read in the UI sweep (`overlap-shots`) and the `p16-*` shots.
- `sw-build --check` fails in the run order because sw.js is not rebuilt in a session (the merge rebuilds it).
