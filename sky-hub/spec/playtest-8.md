# Sky Hub — playtest round 8 (2026-12-16)

Part of [SPEC.md](../SPEC.md): read its core first. What was changed in round 8 and why: the owner's notes left from round 7. The rules themselves are in the area files (`spec/building.md` "The apron at the edge opens with the size", `spec/operations.md` the offers and the moves, `spec/economy.md` the car parks); this is the history of the changes and the measurements behind them.

## The owner's notes

1. *"When all the airlines, or just many, have come, their flights are hard to serve; it is not clear how many terminals are needed — it seems many, more than 10."*
2. *"A small terminal has every stand of its side at once; when it grows the jet bridges look fine but the number of stands does not change. Open the middle half first, two more from the centre at medium, all at large. Closed stands must not be buildable, with a clear message."*
3. *"Maybe do not offer new airlines so actively when the stands are loaded 120–150 %."*
4. *"Aircraft must not come to a terminal that is still being built, even if stands are built next to it."*
5. *"On the phone the meters' pop-up covers the red chip."*
6. *"Airlines do not move to an empty terminal by themselves."*
7. *"In the bot's games the car parks always burn at 300 %."*

## What was measured first

`tools/stands-balance.js` (new) plays the bot and prints, every N months and at each rank, the airlines, the flights, the stands (C / E / F, contact and remote, the aircraft on them at the busiest hour), each terminal's load and the most of its aircraft on the ground, and the car parks.

- **The stands are not the limit in a sensible game.** Sweden's capital, the bot to rank 6 (31 M passengers a year): the stands are 40–48 % full at the busiest hour; no terminal has more than 10 aircraft on the ground at once; the airport has 6 terminals. With `--profile greedy` (the bot accepts every offer, room or not, as a child does) the bot builds stands where they are short and the picture is the same.
- **So "more than 10 terminals" and stands at 300 % are a player who accepts every offer and does not build stands.** The answer is not fewer flights or dearer aircraft but an airport that stops asking for more airlines while its stands or runways are full (note 3), and a terminal that opens its stands with its size (note 2), so that growing a terminal is the way to more contact stands.
- **The car parks.** At rank 4 the bot's passengers wanted about 3 000 places a day and one car park of 300 held them: 300 % all game. 30 % of a domestic terminal's departing passengers driving and parking for 3 days is far above real airports (5–15 %).

## What was changed

1. **The apron at the edge opens with the size** (notes 2 and 4). `edge` in `data/terminals.js`: of the 8 / 10 / 8 tiles of the airside edge (domestic / international / low-cost) a small terminal opens the middle 4 / 6 / 4, a medium one 6 / 8 / 6, a large one all. A stand on a closed part is refused before anything else with "This part of the apron opens when the terminal grows to medium (rank 3)"; with a stand or the apron in hand the closed part is amber and crossed on the map. A terminal being built opens nothing until it is done; a stand on its open part says "Opens with the terminal: no aircraft comes here until it is built" and takes no flight (before, aircraft came to it). The terminal card shows "Apron at the terminal: 4 of 8 places open" and the next size's figure; Expand says how many places it opens. An old save's stands on a closed part keep working (`b.edgeOld`). The stands of a terminal under construction count as "coming" for the first flight, the advice and the bot (`Stands.waiting()`), so the first flight is not later than before (290 s in the bot's game both before and after).
2. **The offers wait while the stands or the runways are full** (note 3). `Airlines.crowd()`: the busiest-hour load of the stands of every code the airlines use and of the runways (`sim/load.js`). Past `OFFER_SLOW_LOAD` (120 %) offers come half as often, past `OFFER_STOP_LOAD` (150 %) none; Airlines and "Who comes if…" say why and what to build ("No new airline asks: the C stands are full at the busy hour (167 %, limit 150 %). Build more C stands").
3. **An airline leaves a short terminal** (note 6). Before, an airline whose terminal was full and who was unhappy because of it stayed. Now at most `AIRLINE_MOVES_MONTH` (2) airlines a month, the biggest first, move from a short terminal to one of their kind with room, whatever their mood. Such a move never splits an airline between two terminals (the first version did, through `Airlines.move`'s fallback, and an airline split that way earned the airport about a quarter less in three years in `tools/offers-check.js`'s branches); the growing airlines move and split as before. A foreign low-cost airline still needs passport booths in the low-cost terminal (unchanged).
4. **The car parks** (note 7). `DRIVER_SHARE` 12 % / 8 % / 6 % (domestic / international / low-cost; was 30 / 20 / 12 %), one figure (`Market.driverShare()`) for the car park's card, its payback and the Load mode. With the share alone the bot's car parks earned half as much late in the game (8 car parks at 70 % instead of 10 at 300 %) and Sweden's capital reached rank 6 an hour later (6.0 h against 5.0 h; the same game with the old share was on time again), so `PARKING_FEE` went from 300 to 600 a stay: a car park earns about as much per passenger as before and needs a third of the places.
5. **The meters' pop-up on the phone** opens under the whole left row of the HUD, so the red alert chip stays visible (note 5).
6. **The bot** (`tools/policy.js`): the `greedy` profile; the stands of a terminal under construction count; the jet bridges ask only for a contact E stand (before the change of the edge it built a remote E stand every month for a bridge that never came).

## The numbers after the change

Sweden's capital, `sensible`, seed 1 (`tools/stands-balance.js --every 3`):

| | before | after |
|---|---|---|
| first flight | 290 s | 290 s |
| car parks at rank 4 (cars a day that want a place / the car parks hold) | 2 900 / 100 — 300 % | 940 / 100 — 300 %; at rank 5 the bot has built enough: 97–113 % |
| stands at the busiest hour, rank 5 | 41–47 % | 35–50 % |
| rank 5 | month 61 | month 64 |

`tools/balance.js --quick` (21 games), before → after: rank 6 on Medium, median 5.0 h → 5.1 h (gr.capital 4.5 → 4.6, gr.island 3.2 → 3.6, se.capital 5.0 → 5.4, se.coast 5.1 → 5.4, se.north 5.2 → 5.1); Hard 1.10–1.15 × Medium; the busiest minute's tasks 8 (the target's limit). The targets that pass and fail are the same as before (the first flight at 5 min and "each terminal kind is the best somewhere" failed before too).

Two things that do not slow the game, measured on the same game: the offers' limit and the moves (`--set OFFER_SLOW_LOAD=99 --set OFFER_STOP_LOAD=99 --set AIRLINE_MOVES_MONTH=0` gives the same game minute for minute; the bot builds stands and terminals before they are full). What slowed it: the car parks' income (see 4 above, fixed by the fee) and, a little, the contact stands a small terminal no longer has (the bot builds remote ones and expands).

## How it was checked

`tools/edge-check.js` (new: the open middle of every kind, size and turn; the minimal airport; a stand at a terminal still built takes no flight of a played day; a stand on the medium part while the terminal grows; an old save; the offers half as often and none; an unhappy airline leaving a short terminal), `tools/connections-check.js` (a stand at either closed end refused with the size and the rank at small, allowed at large: 492 / 492), `tools/placement-check.js`, `tools/flights-check.js` (I5: moving a terminal counts only the stands on its open part), `tools/asks-check.js`, `tools/newbie-check.js`, `tools/cards-check.js`, `tools/info-check.js`, `tools/lacks-check.js`, `tools/load-check.js`, `tools/meters-check.js`, `tools/advice-check.js --quick`, `tools/money-check.js`, `tools/fuel-check.js`, `tools/data-texts-check.js`, `tools/i18n-check.js`, `tools/terminal-check.js`, `tools/offers-check.js` (it now finds the next month with room when its three months have none: `BRANCH_MORE`; and it caught the split of the first version of the moves), `tools/cargo-check.js` (the bot now has room for the cargo terminal four months sooner and built it itself before the check bought it: the check keeps the bot's own purchase off until its own; the first cargo airline comes at month 66 as before, 18 months after the purchase, the limit 14 → 18). `tools/payback-check.js` has the 2 results out of its tolerance it had before (a small international terminal's card is too cautious).

Screens (`tools/shots-round8.js` with `tools/cdp.js`, Russian phone 844 × 390 and English desktop 1440 × 900): the meters' pop-up with the red alert chip on the phone (no overlap), the closed edge in amber with a stand in hand, the ghost's refusal on it ("Эта часть перрона откроется, когда терминал станет большим (ранг 5)"), the terminal card's apron row, a closed stand's card, Airlines with the C stands at 167 %. No console errors.
