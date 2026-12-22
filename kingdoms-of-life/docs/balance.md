# Kingdoms of Life — battle balance of chapter 1

Written by `node kingdoms-of-life/tools/battle-check.js --md`: the starting army (Leader level 1, 20 tier-1 + 8 tier-2) against each neutral of the map on Medium, 60 quick battles each. `ratio` is the neutral's strength against the army (0 — beaten with no losses, 1 — even, 10 — hardly hurt); `word` is what the map shows over it.

| kingdom | neutral | group | army | win | losses | rounds | ratio | word |
|---|---|---|---|---|---|---|---|---|
| arthropods | gLime | near | 5 jellyfish | 100 % | 7 % | 1.9 | 0.32 | very weak |
| arthropods | gUp | near | 10 hallucigenia | 100 % | 3 % | 1.4 | 0.48 | very weak |
| arthropods | gCold1 | near | 10 hallucigenia | 100 % | 3 % | 1.4 | 0.39 | very weak |
| arthropods | gChitin | near | 4 jellyfish, 3 seaCucumber | 100 % | 11 % | 2.4 | 0.50 | weaker |
| arthropods | gMud2 | near | 15 bacteriophage | 100 % | 11 % | 1.4 | 0.44 | very weak |
| arthropods | gAdren | near | 12 hallucigenia | 100 % | 5 % | 2.0 | 0.46 | very weak |
| arthropods | gNitro | middle | 6 wiwaxia | 100 % | 4 % | 2.0 | 0.53 | weaker |
| arthropods | gVitA | middle | 5 wiwaxia, 4 seaCucumber | 100 % | 9 % | 2.4 | 0.45 | very weak |
| arthropods | gReef | middle | 3 stromatoporoid | 100 % | 19 % | 4.0 | 0.66 | weaker |
| arthropods | gCold2 | middle | 8 jellyfish | 100 % | 28 % | 2.1 | 0.52 | weaker |
| arthropods | gMud1 | middle | 8 wiwaxia | 100 % | 11 % | 2.9 | 0.64 | weaker |
| arthropods | gDna | middle | 2 stromatoporoid | 100 % | 8 % | 2.9 | 0.44 | very weak |
| arthropods | gPolyps | middle | 8 jellyfish | 100 % | 28 % | 2.1 | 0.61 | weaker |
| arthropods | gPhos | far | 8 arandaspis | 0 % | 100 % | 4.3 | 1.27 | stronger |
| arthropods | gDepths1 | far | 5 arandaspis | 60 % | 92 % | 6.2 | 0.99 | equal |
| arthropods | gH2s | far | 18 wiwaxia | 20 % | 97 % | 7.0 | 1.03 | equal |
| arthropods | gSmokers | far | 15 urchin | 62 % | 76 % | 4.4 | 0.94 | equal |
| arthropods | gPeroxide | far | 25 jellyfish | 0 % | 100 % | 3.0 | 1.44 | stronger |
| arthropods | gCreatine | far | 9 astraspis | 0 % | 100 % | 3.0 | 2.13 | very strong |
| arthropods | gDepths2 | far | 4 orthoceras | 0 % | 100 % | 3.0 | 1.83 | stronger |
| arthropods | gEq1 | equator | 6 orthoceras | 0 % | 100 % | 2.5 | 1.89 | stronger |
| arthropods | gEq2 | equator | 3 endoceras | 0 % | 100 % | 1.9 | 4.13 | very strong |
| arthropods | boss | equator | 1 greatAnomalocaris | 0 % | 100 % | 2.0 | 5.77 | very strong |
| arthropods | hunter1 | hunter | 20 conodont | 100 % | 50 % | 2.9 | 0.70 | weaker |
| arthropods | hunter2 | hunter | 14 jellyfish | 58 % | 89 % | 4.9 | 0.99 | equal |
| sea | gLime | near | 5 jellyfish | 100 % | 13 % | 1.8 | 0.08 | very weak |
| sea | gUp | near | 10 hallucigenia | 100 % | 23 % | 2.0 | 0.40 | very weak |
| sea | gCold1 | near | 10 hallucigenia | 100 % | 23 % | 2.0 | 0.41 | very weak |
| sea | gChitin | near | 4 jellyfish, 3 seaCucumber | 100 % | 36 % | 3.3 | 0.48 | very weak |
| sea | gMud2 | near | 15 bacteriophage | 100 % | 27 % | 2.0 | 0.42 | very weak |
| sea | gAdren | near | 12 hallucigenia | 100 % | 32 % | 2.1 | 0.48 | very weak |
| sea | gNitro | middle | 6 wiwaxia | 100 % | 39 % | 2.9 | 0.54 | weaker |
| sea | gVitA | middle | 5 wiwaxia, 4 seaCucumber | 100 % | 28 % | 2.9 | 0.49 | very weak |
| sea | gReef | middle | 3 stromatoporoid | 100 % | 41 % | 4.9 | 0.59 | weaker |
| sea | gCold2 | middle | 8 jellyfish | 100 % | 50 % | 2.9 | 0.56 | weaker |
| sea | gMud1 | middle | 8 wiwaxia | 100 % | 65 % | 3.8 | 0.74 | weaker |
| sea | gDna | middle | 2 stromatoporoid | 100 % | 19 % | 4.0 | 0.44 | very weak |
| sea | gPolyps | middle | 8 jellyfish | 100 % | 50 % | 2.9 | 0.67 | weaker |
| sea | gPhos | far | 8 seaScorpion | 0 % | 100 % | 3.5 | 1.60 | stronger |
| sea | gDepths1 | far | 6 seaScorpion | 0 % | 100 % | 4.3 | 1.20 | stronger |
| sea | gH2s | far | 18 wiwaxia | 0 % | 100 % | 4.0 | 1.23 | stronger |
| sea | gSmokers | far | 15 chasmataspis | 40 % | 95 % | 4.5 | 1.04 | equal |
| sea | gPeroxide | far | 25 jellyfish | 0 % | 100 % | 3.0 | 1.54 | stronger |
| sea | gCreatine | far | 10 seaScorpion | 0 % | 100 % | 3.0 | 2.15 | very strong |
| sea | gDepths2 | far | 4 anomalocaris | 0 % | 100 % | 2.0 | 1.96 | stronger |
| sea | gEq1 | equator | 6 anomalocaris | 0 % | 100 % | 1.9 | 1.90 | stronger |
| sea | gEq2 | equator | 3 pentecopterus | 0 % | 100 % | 1.9 | 3.37 | very strong |
| sea | boss | equator | 1 greatAnomalocaris | 0 % | 100 % | 2.0 | 3.85 | very strong |
| sea | hunter1 | hunter | 6 seaScorpion | 0 % | 100 % | 4.3 | 1.23 | stronger |
| sea | hunter2 | hunter | 14 jellyfish | 63 % | 92 % | 4.8 | 0.98 | equal |
| micro | gLime | near | 5 jellyfish | 100 % | 5 % | 1.9 | 0.46 | very weak |
| micro | gUp | near | 10 hallucigenia | 100 % | 4 % | 1.6 | 0.56 | weaker |
| micro | gCold1 | near | 10 hallucigenia | 100 % | 4 % | 1.6 | 0.47 | very weak |
| micro | gChitin | near | 4 jellyfish, 3 seaCucumber | 100 % | 17 % | 2.6 | 0.57 | weaker |
| micro | gMud2 | near | 15 bacteriophage | 100 % | 44 % | 1.9 | 0.68 | weaker |
| micro | gAdren | near | 12 hallucigenia | 100 % | 7 % | 1.8 | 0.48 | very weak |
| micro | gNitro | middle | 6 wiwaxia | 100 % | 5 % | 2.0 | 0.51 | weaker |
| micro | gVitA | middle | 5 wiwaxia, 4 seaCucumber | 100 % | 17 % | 2.6 | 0.53 | weaker |
| micro | gReef | middle | 3 stromatoporoid | 100 % | 22 % | 4.6 | 0.72 | weaker |
| micro | gCold2 | middle | 8 jellyfish | 100 % | 30 % | 2.7 | 0.79 | weaker |
| micro | gMud1 | middle | 8 wiwaxia | 100 % | 13 % | 2.8 | 0.62 | weaker |
| micro | gDna | middle | 2 stromatoporoid | 100 % | 8 % | 3.8 | 0.55 | weaker |
| micro | gPolyps | middle | 8 jellyfish | 100 % | 30 % | 2.7 | 0.71 | weaker |
| micro | gPhos | far | 8 seaScorpion | 0 % | 100 % | 3.0 | 1.97 | stronger |
| micro | gDepths1 | far | 6 seaScorpion | 0 % | 100 % | 3.6 | 1.51 | stronger |
| micro | gH2s | far | 18 wiwaxia | 2 % | 100 % | 5.0 | 1.14 | equal |
| micro | gSmokers | far | 15 chasmataspis | 2 % | 100 % | 4.0 | 1.10 | equal |
| micro | gPeroxide | far | 25 jellyfish | 0 % | 100 % | 2.0 | 1.75 | stronger |
| micro | gCreatine | far | 10 seaScorpion | 0 % | 100 % | 2.9 | 2.34 | very strong |
| micro | gDepths2 | far | 4 orthoceras | 0 % | 100 % | 3.0 | 2.15 | very strong |
| micro | gEq1 | equator | 6 anomalocaris | 0 % | 100 % | 1.5 | 2.31 | very strong |
| micro | gEq2 | equator | 3 pentecopterus | 0 % | 100 % | 1.9 | 4.23 | very strong |
| micro | boss | equator | 1 greatAnomalocaris | 0 % | 100 % | 1.6 | 6.74 | very strong |
| micro | hunter1 | hunter | 20 conodont | 63 % | 63 % | 3.1 | 0.76 | weaker |
| micro | hunter2 | hunter | 14 jellyfish | 8 % | 100 % | 4.6 | 1.16 | equal |

<!-- bot -->

## The bot: chapter 1 to its end

Written by `node kingdoms-of-life/tools/bot.js --md` (24 seeds a row). good: a careful child who knows the rules (one Leader; skills, the Upwelling early, currents, a margin of settlers for the guard's battle, keeps away from hunters); decent: the plan of a thinking child (near guards, the chain, then the next biome that stays: open the variant that lives there, hire, settle); lazy: the same without evolving; passive: never settles nor evolves. `biomes / K`: the biomes where life survived, and how many the difficulty needs. Battles are a game's average, the last column the two most common outcomes.

| profile | kingdom | difficulty | win | stars | biomes / K | first DNA day | settled (lost to hunters) | battles won / lost | the catastrophe left life in |
|---|---|---|---|---|---|---|---|---|---|
| good | arthropods | easy | 100 % | 2 | 3 / 2 | 4 | 3 (0) | 7 / 0 | cold+depths+smokers ×24 |
| good | arthropods | medium | 83 % | 0.9 | 2.9 / 3 | 8 | 3 (0) | 7.3 / 0 | cold+depths+smokers ×18, cold+smokers ×3 |
| good | arthropods | hard | 42 % | 0.4 | 2.4 / 3 | 8 | 2.4 (0) | 7.3 / 0 | cold+depths ×14, cold+depths+smokers ×10 |
| good | sea | easy | 100 % | 2 | 3 / 2 | 4 | 3 (0) | 7 / 0 | cold+depths+smokers ×24 |
| good | sea | medium | 63 % | 0.6 | 2.6 / 3 | 7 | 2.6 (0) | 7.7 / 0 | cold+depths+smokers ×15, cold+depths ×9 |
| good | sea | hard | 54 % | 0.5 | 2.5 / 3 | 7 | 2.5 (0) | 7.3 / 0.2 | cold+depths+smokers ×13, cold+depths ×11 |
| good | micro | easy | 100 % | 2 | 3 / 2 | 4 | 3 (0) | 7 / 0 | cold+depths+smokers ×24 |
| good | micro | medium | 63 % | 0.8 | 2.8 / 3 | 8 | 3.1 (0.2) | 8.2 / 0.2 | cold+depths+smokers ×9, cold+depths ×6 |
| good | micro | hard | 21 % | 0.3 | 1.8 / 3 | 8 | 2.8 (0.9) | 6.9 / 0.1 | cold ×11, cold+depths ×6 |
| decent | arthropods | easy | 100 % | 2 | 3 / 2 | 4 | 3 (0) | 8.4 / 0 | cold+depths+smokers ×16, cold+depths+mud ×8 |
| decent | arthropods | medium | 17 % | 0.2 | 1.9 / 3 | 7 | 2.6 (0.5) | 8.6 / 0.2 | cold+depths ×11, cold ×7 |
| decent | arthropods | hard | 0 % | 0 | 1.6 / 3 | 7 | 2.4 (0.8) | 8.2 / 0.2 | cold+depths ×12, cold ×10 |
| decent | sea | easy | 100 % | 2 | 3 / 2 | 4 | 3 (0) | 8 / 0 | cold+depths+smokers ×24 |
| decent | sea | medium | 46 % | 0.5 | 2.4 / 3 | 7 | 2.7 (0.1) | 8.3 / 0.1 | cold+depths+smokers ×9, cold+depths ×8 |
| decent | sea | hard | 4 % | 0 | 1.6 / 3 | 7 | 2.2 (0.6) | 8 / 0.1 | cold+depths ×11, cold ×10 |
| decent | micro | easy | 100 % | 2 | 3 / 2 | 4 | 3 (0) | 9 / 0.3 | depths+cold+smokers ×15, depths+cold+mud ×4 |
| decent | micro | medium | 29 % | 0.3 | 2.3 / 3 | 7 | 2.8 (0.5) | 8.5 / 0 | cold+depths ×15, cold+depths+smokers ×5 |
| decent | micro | hard | 13 % | 0.1 | 1.8 / 3 | 7 | 2.4 (0.6) | 8.2 / 0.1 | cold+depths ×13, cold ×8 |
| lazy | arthropods | easy | 0 % | 0 | 0 / 2 | 4 | 0 (0) | 5 / 0 | none ×24 |
| lazy | arthropods | medium | 0 % | 0 | 0 / 3 | 7 | 0 (0) | 5 / 0 | none ×24 |
| lazy | arthropods | hard | 0 % | 0 | 0 / 3 | 7 | 0 (0) | 5 / 0 | none ×24 |
| lazy | sea | easy | 0 % | 0 | 1 / 2 | 4 | 1 (0) | 7 / 0 | depths ×24 |
| lazy | sea | medium | 0 % | 0 | 0.9 / 3 | 7 | 1 (0.2) | 6.7 / 0.1 | depths ×21, none ×3 |
| lazy | sea | hard | 0 % | 0 | 0.3 / 3 | 7 | 1 (0.6) | 6.5 / 0 | none ×16, depths ×8 |
| lazy | micro | easy | 0 % | 0 | 0 / 2 | 4 | 0 (0) | 5 / 0 | none ×24 |
| lazy | micro | medium | 0 % | 0 | 0 / 3 | 7 | 0 (0) | 5 / 0 | none ×24 |
| lazy | micro | hard | 0 % | 0 | 0 / 3 | 7 | 0 (0) | 5 / 0 | none ×24 |
| passive | arthropods | easy | 0 % | 0 | 0 / 2 | 5 | 0 (0) | 4 / 0 | none ×24 |
| passive | arthropods | medium | 0 % | 0 | 0 / 3 | 7 | 0 (0) | 4 / 0 | none ×24 |
| passive | arthropods | hard | 0 % | 0 | 0 / 3 | 7 | 0 (0) | 4 / 0 | none ×24 |
| passive | sea | easy | 0 % | 0 | 0 / 2 | 5 | 0 (0) | 4 / 0 | none ×24 |
| passive | sea | medium | 0 % | 0 | 0 / 3 | 7 | 0 (0) | 4 / 0 | none ×24 |
| passive | sea | hard | 0 % | 0 | 0 / 3 | 7 | 0 (0) | 4 / 0.1 | none ×24 |
| passive | micro | easy | 0 % | 0 | 0 / 2 | 5 | 0 (0) | 4 / 0 | none ×24 |
| passive | micro | medium | 0 % | 0 | 0 / 3 | 7 | 0 (0) | 4 / 0 | none ×24 |
| passive | micro | hard | 0 % | 0 | 0 / 3 | 7 | 0 (0) | 4 / 0 | none ×24 |

- Out of its range: good sea medium: win 63 % (the goal: 65 %–90 %)
- Out of its range: good micro medium: win 63 % (the goal: 65 %–90 %)
- Out of its range: decent arthropods medium: win 17 % (the goal: 20 %–50 %)

<!-- bot end -->

### What changed in session 6a and why

Why a settlement took 10–12 days (a day-by-day trace of the bot, `--log --fights`): the creatures set the pace, not the Leader's steps. Sugar and Protein, made from carbon, pay for the buildings and for the settlers alike, so the Nests held 20–30 creatures nobody could pay for while the Leader waited at home; the C stock was spent on buildings and the N stock was not the limit. The first hunter of Medium woke at (15, 1), 5 tiles from the first natural settlement (the cold site), and raided it: a garrison of level 1 creatures never beats a hunter. The depths and the vents, the third biome Medium needs, had far guards (9 sea scorpions, 20 chasmataspis) for a sea army that had lost a third of its creatures on the 3 stromatoporoids of the DNA link.

The data changed (old → new):

| What | Where | Old | New | Why |
|---|---|---|---|---|
| Colony Centre C a day | `CENTRE_C` | 50 / 80 / 110 | 60 / 100 / 140 | carbon is what Sugar and Protein are made of; the strongest single change |
| Algae Garden, Protein Factory (and the vent bacteria) a day | `PROCESSES.*.perLevel` | 3 / 6 / 9 | 4 / 8 / 12 | more creatures paid for each day |
| Colony Centre 2 | `BUILDINGS.centre` | 20 Sugar + 120 C | 15 Sugar + 100 C | the Exchange and the Incubator open sooner |
| Leader Incubator | `BUILDINGS.incubator` | 30 Sugar + 120 C | 20 Sugar + 120 C | a second Leader is a fair choice, not a luxury |
| Second Leader | `LEADER_HIRE` | 30 Sugar + 30 Protein | 20 + 20 | the same |
| Creatures a settlement needs | `SETTLE_MIN` | 10 | 8 | one week of a Nest founds a settlement: less waiting at home |
| DNA link guard | `gDna` | 3 stromatoporoids | 2 | the sea's start army lost 70 % of its creatures there on day 2 |
| Depths guard | `gDepths1` | 9 sea scorpions / arandaspis | 6 | a "far" guard on the biome the sea lives in without evolving |
| Vents guard | `gSmokers` | 20 chasmataspis / urchins | 15 | the third biome of Medium |
| The sea's first hunter | `CHAPTERS[1].hunters` | 7 sea scorpions | 6 | 1.5 times the start army, the arthropods' first hunter is 0.7 |
| Where the hunters start | `MAP_CH1.hunterSpawns` | (19, 16), (15, 1), (8, 22), (29, 3) | (19, 16), (29, 3), (8, 22), (15, 1) | the second hunter of Medium no longer wakes next to the cold site |
| Hard: days, K | `CHAPTERS[1].cat.days`, `K` | 35, 4 | 42, 3 | three biomes take a careful player about 40 days; four in 35 were never reached |
| Hard: neutrals, start, hunters | `DIFFICULTY.hard` | × 1.3, × 0.75, 3 | × 1.2, × 0.9, 2 | with K 3 and 42 days the good bot then wins about a third of the seeds |

Kept: Medium's catastrophe on day 42 (week 6) and K 3, nest growth, creature prices, the N sources, `HUNTER_START_WEEK`.

The bot: `good` is `decent` played with more care (skills, the Upwelling early for its phosphorus, currents ridden when shorter, the settlers the guard's battle will cost hired on top, fights on the way only when cheap, a hunter only with a wide margin, never a night within a hunter's reach). A second Leader (`--l2`) made the bot worse in every test (one test, arthropods on Medium: 83 % with one Leader, 29 % with two): with creatures as the limit, two Leaders share one army. A human can still use the second Leader for scouting, sources and defence; it is cheaper now.

The checks moved with the data: `tools/evolution-check.js`'s hunter test now removes the guards of the sources it gives the player (with the new spawns no hunter reached an unguarded source in 21 days; a hunter never takes a guarded one). The battle-check curve stays near < middle < far < equator.

Earlier (session 5b) the bot won only Easy: its first settlement came on days 22 to 30, and changes tried one by one with `--tweak` (costs, growth, stock, guards, neutral growth, hunters) did not win Medium alone.

Where it landed (24 seeds a row, the table above): Easy is won always by good and decent (2 stars); Medium by good on 75 % (arthropods) and 67 % (sea) of the seeds, by decent on 17 % and 33 %; Hard by good on 13 % (arthropods) and 63 % (sea). The NOTE lines are a few seeds off their ranges. Open questions for a play test: the kingdoms differ on Hard (not yet clear why: the arthropods' bot more often ends with cold + depths and misses the vents), and a won Medium usually has 1 star (2 need the Muddy Floor too, 3 the Master of the Era, which the bot never fights).

### What changed in session 6b (the Microworld) and why

The other two kingdoms' rows did not move (the same numbers as in session 6a). The changes below touch only the Microworld, or the rules it brought in.

| What | Where | Old | New | Why |
|---|---|---|---|---|
| The second hunter of Medium and Hard | `CHAPTERS[1].hunters` | 6 sea scorpions for every kingdom | `notFor: ['micro']`: the Microworld meets the jellyfish and the hallucigenia instead | it raided every Microworld settlement in the depths; the good bot won 0 % of Medium |
| Bacterium Health | `UNITS.bacterium.hp` | 3 | 4 | the tier 1 garrison lost every small fight; with the hunter change alone Medium was 58 %, Hard 33 % |
| Stromatolite spawn | `SPAWN_ROUNDS` | every round | the first 3 rounds | two immobile armies spawned bacteria for ever: 36 stalls in the random battles (more than 1 %) |
| Division (+10 % of the lost back each round, levels 1–2) | `beginRound` | the Leader's army only | every Microworld stack, with or without a Leader | a garrison of level 1 creatures must be able to hold a settlement |

Tried with `--tweak` (good bot, Microworld, Medium / Hard): the hunter change alone 58 % / 33 %; with bacterium Health 4 75 % / 33 % (chosen); with also sulfur bacteria Defence 3 and Health 5 92 % / 46 % (too easy on Medium); only stat boosts with the sea scorpion hunter kept 0 %.

Where it landed: good 100 / 75 / 33 %, decent 100 / 29 / 17 %, lazy and passive 0 %. The battle-check curve: near 0.60, middle 0.70, far 1.67, equator 4.16 (rising). The Muddy Floor's 15 bacteriophages (a virus deals ×2 to the Microworld) cost the Microworld about 70 % of its army, but it still wins: a lesson that some fights are better left alone.

### What changed in session 6c and why

The problem: on Hard the good bot won 13 % with the arthropods but 63 % with the Sea Dwellers. A trace (`--log --fights`, Hard, 24 seeds) showed two different limits:

- **The Sea Dwellers** were bound by time, not by fights. Swimmers (+2 Leader move points a day) reach the cold site, the depths and the vents early, and their fights there were sure wins. Hard's neutrals × 1.2 did not slow them, and the start × 0.9 was only a small cut, so Hard was about as hard as Medium for them.
- **The arthropods** lost many creatures at the depths guard (6 arandaspis, × 1.2 on Hard = 7) and to the jellyfish (food-chain link 3 against their link-2 creatures from week 2). They reached the depths around day 35, too late to settle the vents as well.

The data changed (old → new):

| What | Where | Old | New | Why |
|---|---|---|---|---|
| Hard: starting atoms and molecules | `DIFFICULTY.hard.start` | × 0.9 | × 0.7 | slows every kingdom's first week; the only lever that slowed the Sea Dwellers without a cliff |
| The depths guard for the arthropods | `gDepths1.alt` in `data/maps/ch1.js` | 6 arandaspis | 5 | the arthropods' bottleneck; the other kingdoms keep their guard |

Tried with `--tweak` (good bot, Hard): asaphus Health 7 → arthropods 29 % on Hard but 100 % on Medium (too easy); the depths guard 5 alone → arthropods 63 % (the sea stayed at 63 %); the start × 0.7 alone → sea 54 %; neutrals × 1.3 → sea 0 % (a cliff); the start × 0.7 with the depths guard 5 (chosen) → on 48 seeds arthropods 23 %, sea 46 %, Microworld 35 %; the start × 0.65 spread the kingdoms wider again.

The goals moved with it (`tools/bot.js`): good wins Easy almost always, Medium on 65–90 % of the seeds, Hard on 15–60 % (tuned to 20–50 %); decent 20–50 % on Medium; lazy and passive never.

Where it landed (24 seeds a row, the table above): good Hard arthropods 25 %, sea 54 %, Microworld 33 % (was 13 / 63 / 33); good Medium 88 / 67 / 75 %; Easy 100 % everywhere; decent Medium 13 / 33 / 29 %; lazy and passive 0 %. Open: decent arthropods on Medium (13 %) are under their 20 % goal, and the sea on Hard is a little above 50 %. A play test should say whether a child feels the difference.

### Session 7a: the path rule, no data change

A path now goes round every object and colony and enters only the one it ends on (spec/adventure.md › Map). The bot (24 seeds) then lost a lot on Hard: good Hard arthropods 25 → 10 %, Microworld 35 → 10 % (48 seeds), Microworld Medium 75 → 8 %. A `--tweak` that let the paths cross only the Marine Snow piles brought every row back, so the cause was one thing: the bot had been picking up the snow of its battles on the way by chance, and those atoms paid for creatures. A child sees the piles on the map and taps them, so the bot now does the same: before a walk it visits the first pile its straight way (the path with the piles put aside) would cross (`snowDetour` in `tools/bot.js`). A detour of a fixed budget instead (any pile within 0.5–8 move points of the way) gave 33–50 % on Microworld Medium and 58–79 % on its Hard: it changed the timing too much.

Where it landed (the table above): the same as after session 6c — good Medium 88 / 67 / 75 %, Hard 25 / 50 / 33 % (arthropods / sea / Microworld), Easy 100 %; decent Medium 13 / 33 / 29 %; lazy and passive 0 %. No number in `constants.js` or `data/` changed. Splitting stacks, hiring to the garrison and settling with part of a stack did not move the bot (it keeps whole stacks).

### Session 7c: settling with part of a stack, tried and left off

The good bot was taught one use of splitting: `--leave N` founds a settlement with N creatures of its founders (the biggest stacks first) and keeps the rest of a split stack in the army. Good, Medium / Hard (arthropods / sea / Microworld), 24 seeds:

| good bot | Medium | Hard |
|---|---|---|
| whole stacks (the default) | 88 / 67 / 75 % | 25 / 50 / 33 % |
| `--leave 12` | 79 / 50 / 96 % | 13 / 71 / 54 % |
| `--leave 16` | 25 / 92 / 96 % | 8 / 71 / 46 % |

It moves the kingdoms apart instead of together: the Sea Dwellers and the Microworld keep more creatures for the next guard and win more, while the arthropods' small garrisons are lost to hunters (0.8 settlements a game with 12) or, with 16, they no longer reach the depths. Bringing it into range would need new data for all three kingdoms, so the bot keeps whole stacks (the table above is unchanged) and `--leave` stays as an experiment. For a child, splitting is still worth it: a settlement needs only 8, and a bigger army stays with the Leader. Open as before: decent arthropods on Medium (13 %) are under their 20 % goal; no data was changed for it in this session.

<!-- mistakes -->

## Mistakes: can a child still win after them

Written by `node kingdoms-of-life/tools/mistakes-check.js --md` (6 seeds a cell): the good bot plays the chapter while the child's mistake is made each morning (or the bot is kept from what the child does not do). A cell is the win rate after the mistake on Medium (in brackets without it) / on Easy. Recoverable: no when not even Easy is won after it (a soft-lock); "a big loss" when Medium falls below half. "The game before it" is what the game said at the moment of the mistake (a refusal, a warning line), "after it" the advice line or the mentor's hint met later.

| mistake | arthropods | sea | micro | recoverable | the game before it | after it |
|---|---|---|---|---|---|---|
| none: no mistake: the good bot as it is | 100 % / 100 % | 100 % / 100 % | 83 % / 100 % |  | — | hint midCheck · hint centre |
| hireAll: hires every creature on day 1, before the Algae Garden (the Nest card's Max) | 100 % (100 %) / 100 % | 17 % (100 %) / 100 % | 67 % (83 %) / 100 % | yes, a big loss on Medium | Nest card: The slider keeps 10 Sugar to start a settlement; Max spends it too. · Nest 2 card: Keep 5 Sugar for the Algae Garden: without it no new Sugar comes. | advice: Assemble the Glucose blueprint: it opens the Algae Garden. · hint midCheck |
| hireDaily: hires every creature of every Nest each morning (the Nest cards' Max), keeps no Sugar | 0 % (100 %) / 100 % | 0 % (100 %) / 100 % | 67 % (83 %) / 100 % | yes, a big loss on Medium | Nest card: The slider keeps 10 Sugar to start a settlement; Max spends it too. · Nest 1 card: Keep 5 Sugar for the Algae Garden: without it no new Sugar comes. | hint midCheck · hint centre |
| buildAll: spends its Sugar on the dearest building it can each morning for 10 days | 100 % (100 %) / 100 % | 67 % (100 %) / 100 % | 67 % (83 %) / 100 % | yes | — | hint midCheck · hint sugarFloor |
| exchangeFirst: raises the Colony Centre and builds the Exchange and the Incubator before the Algae Garden | 0 % (100 %) / 100 % | 0 % (100 %) / 100 % | 50 % (83 %) / 100 % | yes, a big loss on Medium | refused centre: Keep 5 Sugar for the Algae Garden: without it no new Sugar comes. | hint centre · hint midCheck |
| leaderEarly: builds the Leader Incubator and hatches a second Leader as soon as it can | 67 % (100 %) / 100 % | 0 % (100 %) / 100 % | 67 % (83 %) / 100 % | yes, a big loss on Medium | refused: Needs 20 🍬 20 💪: short of 12 💪. · refused: Needs 20 🍬 20 💪: short of 6 🍬. | hint midCheck · hint centre |
| centreLate: does not raise the Colony Centre before day 22 | 0 % (100 %) / 100 % | 0 % (100 %) / 100 % | 50 % (83 %) / 100 % | yes, a big loss on Medium | — | hint centre · hint midCheck |
| centreNever: never raises the Colony Centre | 0 % (100 %) / 100 % | 0 % (100 %) / 100 % | 0 % (83 %) / 100 % | yes, a big loss on Medium | — | hint centre · hint midCheck |
| tradeAway: trades all its Sugar and Protein for carbon the day the Exchange stands | 33 % (100 %) / 100 % | 17 % (100 %) / 100 % | 67 % (83 %) / 100 % | yes, a big loss on Medium | Exchange: Carbon is what every building is made of: trade only what you do not need today. · Exchange warns: Carbon comes every day for free: Sugar traded for it loses half of what it cost. | hint midCheck · advice: Mutation of the week: Asaphus ⚔ opens for 3 🧬 instead of 5. |
| tradeCarbon: trades all its carbon for nitrogen every day for a week once the Exchange stands | 100 % (100 %) / 100 % | 17 % (100 %) / 100 % | 67 % (83 %) / 100 % | yes, a big loss on Medium | Exchange: Carbon is what every building is made of: trade only what you do not need today. · Exchange warns: Carbon is what every building is made of: trade only what you do not need today. | hint midCheck · hint centre |
| noGlucose: ignores the tutorial: no glucose (so no Algae Garden) for a week | 50 % (100 %) / 100 % | 33 % (100 %) / 100 % | 67 % (83 %) / 100 % | yes, a big loss on Medium | — | advice: Assemble the Glucose blueprint: it opens the Algae Garden. · hint midCheck |
| noBlueprints: never assembles the glycine and DNA link blueprints in the first two weeks | 17 % (100 %) / 100 % | 0 % (100 %) / 100 % | 17 % (83 %) / 100 % | yes, a big loss on Medium | — | hint assembleBp · advice: Assemble the Glycine blueprint: it opens the Protein Factory. |
| wrongBiome: swims its army towards the far Deep Sea in the first five days | 0 % (100 %) / 100 % | 0 % (100 %) / 100 % | 0 % (83 %) / 100 % | yes, a big loss on Medium | the path's toast: some stacks cannot live in the cold (Speed and Defence lower there; the way to the variant) | hint midCheck |
| settleShallows: founds its first settlement in the Warm Shallows (they vanish in the glaciation) | 0 % (100 %) / 100 % | 83 % (100 %) / 100 % | 17 % (83 %) / 100 % | yes, a big loss on Medium | site card: The Warm Shallows vanishes in the glaciation: nobody survives here. Settle a biome that stays too. | hint midCheck |
| weakSettlement: leaves only 8 creatures in each settlement (the hunters raid them) | 67 % (100 %) / 100 % | 50 % (100 %) / 100 % | 100 % (83 %) / 100 % | yes | — | hint midCheck · hint centre |
| combatFirst: spends its DNA on the combat variants first (days 1–20) | 17 % (100 %) / 100 % | 0 % (100 %) / 100 % | 33 % (83 %) / 100 % | yes, a big loss on Medium | Evolution: Your settlers need Volvox ❄ first: for Muddy Floor, Cold Sea. · Evolution: Your settlers need Conodont ❄ first: for Muddy Floor, Cold Sea. | hint midCheck · hint centre |
| noMutation: never uses the mutation of the week (pays the full price) | 83 % (100 %) / 100 % | 83 % (100 %) / 100 % | 83 % (83 %) / 100 % | yes | — | hint midCheck · hint centre |
| instincts: spends its Sugar on instincts in a battle before the Algae Garden (day 1) | 100 % (100 %) / 100 % | 100 % (100 %) / 100 % | 83 % (83 %) / 100 % | yes | — | hint midCheck · hint centre |

<!-- mistakes end -->
