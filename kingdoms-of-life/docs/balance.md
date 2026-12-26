# Kingdoms of Life — battle balance of chapter 1

Written by `node kingdoms-of-life/tools/battle-check.js --md`: the starting army (Leader level 1, 20 tier-1 + 8 tier-2) against each neutral of the map on Medium, 60 quick battles each. `ratio` is the neutral's strength against the army (0 — beaten with no losses, 1 — even, 10 — hardly hurt); `word` is what the map shows over it.

| kingdom | neutral | group | army | win | losses | rounds | ratio | word |
|---|---|---|---|---|---|---|---|---|
| arthropods | gLime | near | 5 jellyfish | 100 % | 7 % | 1.9 | 0.32 | very weak |
| arthropods | gUp | near | 10 hallucigenia | 100 % | 3 % | 1.4 | 0.48 | very weak |
| arthropods | gCold1 | near | 10 hallucigenia | 100 % | 3 % | 1.4 | 0.39 | very weak |
| arthropods | gChitin | near | 4 jellyfish, 3 seaCucumber | 100 % | 8 % | 2.4 | 0.53 | weaker |
| arthropods | gMud2 | near | 15 bacteriophage | 100 % | 11 % | 1.4 | 0.44 | very weak |
| arthropods | gAdren | near | 12 hallucigenia | 100 % | 5 % | 2.0 | 0.46 | very weak |
| arthropods | gNitro | middle | 7 wiwaxia | 100 % | 7 % | 2.4 | 0.60 | weaker |
| arthropods | gVitA | middle | 5 wiwaxia, 4 seaCucumber | 100 % | 9 % | 2.5 | 0.45 | very weak |
| arthropods | gReef | middle | 3 stromatoporoid | 100 % | 19 % | 4.0 | 0.66 | weaker |
| arthropods | gCold2 | middle | 8 jellyfish | 100 % | 28 % | 2.1 | 0.52 | weaker |
| arthropods | gMud1 | middle | 8 wiwaxia | 100 % | 11 % | 2.9 | 0.64 | weaker |
| arthropods | gDna | middle | 2 stromatoporoid | 100 % | 8 % | 3.0 | 0.46 | very weak |
| arthropods | gPolyps | middle | 8 jellyfish | 100 % | 28 % | 2.1 | 0.61 | weaker |
| arthropods | gSwarm | middle | 7 foraminifer, 6 radiolarian | 100 % | 22 % | 3.1 | 0.55 | weaker |
| arthropods | gPhos | far | 8 arandaspis | 0 % | 100 % | 4.3 | 1.27 | stronger |
| arthropods | gDepths1 | far | 5 arandaspis | 60 % | 92 % | 6.2 | 0.99 | equal |
| arthropods | gH2s | far | 18 wiwaxia | 27 % | 96 % | 7.2 | 1.03 | equal |
| arthropods | gSmokers | far | 15 urchin | 62 % | 76 % | 4.4 | 0.94 | equal |
| arthropods | gPeroxide | far | 25 jellyfish | 0 % | 100 % | 3.0 | 1.44 | stronger |
| arthropods | gCreatine | far | 9 astraspis | 0 % | 100 % | 3.0 | 2.13 | very strong |
| arthropods | gDepths2 | far | 4 orthoceras | 0 % | 100 % | 3.0 | 1.83 | stronger |
| arthropods | gEq1 | equator | 6 orthoceras | 0 % | 100 % | 2.5 | 1.89 | stronger |
| arthropods | gEq2 | equator | 3 endoceras | 0 % | 100 % | 1.9 | 4.13 | very strong |
| arthropods | boss | equator | 1 greatAnomalocaris | 0 % | 100 % | 2.0 | 5.77 | very strong |
| arthropods | hunter1 | hunter | 20 conodont | 100 % | 50 % | 2.9 | 0.70 | weaker |
| arthropods | hunter2 | hunter | 10 jellyfish | 100 % | 46 % | 3.1 | 0.66 | weaker |
| sea | gLime | near | 5 jellyfish | 100 % | 13 % | 1.8 | 0.08 | very weak |
| sea | gUp | near | 10 hallucigenia | 100 % | 23 % | 2.0 | 0.40 | very weak |
| sea | gCold1 | near | 10 hallucigenia | 100 % | 23 % | 2.0 | 0.41 | very weak |
| sea | gChitin | near | 4 jellyfish, 3 seaCucumber | 100 % | 36 % | 3.3 | 0.48 | very weak |
| sea | gMud2 | near | 15 bacteriophage | 100 % | 27 % | 2.0 | 0.42 | very weak |
| sea | gAdren | near | 12 hallucigenia | 100 % | 32 % | 2.1 | 0.48 | very weak |
| sea | gNitro | middle | 5 wiwaxia | 100 % | 27 % | 2.7 | 0.42 | very weak |
| sea | gVitA | middle | 5 wiwaxia, 4 seaCucumber | 100 % | 68 % | 4.6 | 0.70 | weaker |
| sea | gReef | middle | 3 stromatoporoid | 100 % | 41 % | 4.9 | 0.59 | weaker |
| sea | gCold2 | middle | 8 jellyfish | 100 % | 50 % | 2.9 | 0.56 | weaker |
| sea | gMud1 | middle | 8 wiwaxia | 100 % | 65 % | 3.8 | 0.74 | weaker |
| sea | gDna | middle | 2 stromatoporoid | 100 % | 17 % | 3.4 | 0.39 | very weak |
| sea | gPolyps | middle | 8 jellyfish | 100 % | 50 % | 2.9 | 0.67 | weaker |
| sea | gSwarm | middle | 7 foraminifer, 6 radiolarian | 100 % | 50 % | 4.1 | 0.64 | weaker |
| sea | gPhos | far | 8 seaScorpion | 0 % | 100 % | 3.5 | 1.60 | stronger |
| sea | gDepths1 | far | 6 seaScorpion | 0 % | 100 % | 4.3 | 1.20 | stronger |
| sea | gH2s | far | 18 wiwaxia | 23 % | 97 % | 6.5 | 1.01 | equal |
| sea | gSmokers | far | 12 chasmataspis | 53 % | 81 % | 4.0 | 0.82 | weaker |
| sea | gPeroxide | far | 25 jellyfish | 0 % | 100 % | 3.0 | 1.54 | stronger |
| sea | gCreatine | far | 10 seaScorpion | 0 % | 100 % | 3.0 | 2.15 | very strong |
| sea | gDepths2 | far | 4 anomalocaris | 0 % | 100 % | 2.0 | 1.96 | stronger |
| sea | gEq1 | equator | 6 anomalocaris | 0 % | 100 % | 1.9 | 1.90 | stronger |
| sea | gEq2 | equator | 3 pentecopterus | 0 % | 100 % | 1.9 | 3.37 | very strong |
| sea | boss | equator | 1 greatAnomalocaris | 0 % | 100 % | 2.0 | 3.85 | very strong |
| sea | hunter1 | hunter | 4 seaScorpion | 98 % | 87 % | 5.9 | 0.98 | equal |
| sea | hunter2 | hunter | 10 jellyfish | 100 % | 67 % | 3.0 | 0.75 | weaker |
| micro | gLime | near | 5 jellyfish | 100 % | 5 % | 1.9 | 0.46 | very weak |
| micro | gUp | near | 10 hallucigenia | 100 % | 4 % | 1.6 | 0.56 | weaker |
| micro | gCold1 | near | 10 hallucigenia | 100 % | 4 % | 1.6 | 0.47 | very weak |
| micro | gChitin | near | 4 jellyfish, 3 seaCucumber | 100 % | 14 % | 2.1 | 0.50 | weaker |
| micro | gMud2 | near | 15 bacteriophage | 100 % | 44 % | 1.9 | 0.68 | weaker |
| micro | gAdren | near | 12 hallucigenia | 100 % | 7 % | 1.8 | 0.48 | very weak |
| micro | gNitro | middle | 5 wiwaxia | 100 % | 4 % | 1.9 | 0.30 | very weak |
| micro | gVitA | middle | 5 wiwaxia, 4 seaCucumber | 100 % | 19 % | 2.8 | 0.53 | weaker |
| micro | gReef | middle | 3 stromatoporoid | 100 % | 22 % | 4.6 | 0.72 | weaker |
| micro | gCold2 | middle | 8 jellyfish | 100 % | 30 % | 2.7 | 0.79 | weaker |
| micro | gMud1 | middle | 8 wiwaxia | 100 % | 13 % | 2.8 | 0.62 | weaker |
| micro | gDna | middle | 2 stromatoporoid | 100 % | 8 % | 3.4 | 0.57 | weaker |
| micro | gPolyps | middle | 8 jellyfish | 100 % | 30 % | 2.7 | 0.71 | weaker |
| micro | gSwarm | middle | 7 foraminifer, 6 radiolarian | 100 % | 36 % | 4.0 | 0.62 | weaker |
| micro | gPhos | far | 8 seaScorpion | 0 % | 100 % | 3.0 | 1.97 | stronger |
| micro | gDepths1 | far | 6 seaScorpion | 0 % | 100 % | 3.6 | 1.51 | stronger |
| micro | gH2s | far | 18 wiwaxia | 0 % | 100 % | 5.0 | 1.07 | equal |
| micro | gSmokers | far | 13 chasmataspis | 43 % | 85 % | 4.0 | 1.01 | equal |
| micro | gPeroxide | far | 25 jellyfish | 0 % | 100 % | 2.0 | 1.75 | stronger |
| micro | gCreatine | far | 10 seaScorpion | 0 % | 100 % | 2.9 | 2.34 | very strong |
| micro | gDepths2 | far | 4 orthoceras | 0 % | 100 % | 3.0 | 2.15 | very strong |
| micro | gEq1 | equator | 6 anomalocaris | 0 % | 100 % | 1.5 | 2.31 | very strong |
| micro | gEq2 | equator | 3 pentecopterus | 0 % | 100 % | 1.9 | 4.23 | very strong |
| micro | boss | equator | 1 greatAnomalocaris | 0 % | 100 % | 1.6 | 6.74 | very strong |
| micro | hunter1 | hunter | 20 conodont | 63 % | 63 % | 3.1 | 0.76 | weaker |
| micro | hunter2 | hunter | 8 jellyfish | 100 % | 31 % | 2.9 | 0.70 | weaker |

<!-- bot -->

## The bot: chapter 1 to its end

Written by `node kingdoms-of-life/tools/bot.js --md` (24 seeds a row). Each seed plays its own map (session 10e). good: a careful child who knows the rules and reads the map (one Leader; skills, the Upwelling early, currents, a margin of settlers for the guard's battle, keeps away from hunters); decent: the plan of a thinking child (near guards, the chain, then the next biome that stays: open the variant that lives there, hire, settle); lazy: the same without evolving; passive: never settles nor evolves. `biomes / K`: the biomes where life survived, and how many the difficulty needs. Battles are a game's average, the last column the two most common outcomes.

| profile | kingdom | difficulty | win | stars | biomes / K | first DNA day | settled (lost to hunters) | battles won / lost | the catastrophe left life in |
|---|---|---|---|---|---|---|---|---|---|
| good | arthropods | easy | 100 % | 2.6 | 3 / 2 | 4.3 | 3 (0) | 7.5 / 0 | cold+depths+smokers ×23, cold+depths+mud ×1 |
| good | arthropods | medium | 83 % | 1.6 | 3 / 3 | 7.4 | 3.1 (0) | 7.6 / 0 | cold+depths+smokers ×15, cold+depths ×4 |
| good | arthropods | hard | 54 % | 1 | 2.6 / 3 | 7.5 | 2.8 (0.1) | 7.4 / 0 | cold+depths ×9, cold+depths+smokers ×9 |
| good | sea | easy | 100 % | 2.7 | 3 / 2 | 4 | 3 (0) | 7.2 / 0 | cold+depths+smokers ×22, cold+smokers+depths ×1 |
| good | sea | medium | 63 % | 0.9 | 2.6 / 3 | 7 | 2.7 (0) | 7.5 / 0 | cold+depths+smokers ×15, cold+depths ×9 |
| good | sea | hard | 71 % | 1.2 | 2.8 / 3 | 7.2 | 2.8 (0) | 8 / 0 | cold+depths+smokers ×15, cold+depths ×7 |
| good | micro | easy | 100 % | 2.7 | 3 / 2 | 4.3 | 3 (0) | 7.1 / 0 | cold+depths+smokers ×19, cold+depths+mud ×3 |
| good | micro | medium | 50 % | 0.8 | 2.6 / 3 | 7.4 | 2.7 (0) | 7.9 / 0 | cold+depths ×11, cold+depths+smokers ×9 |
| good | micro | hard | 54 % | 1 | 2.7 / 3 | 7.5 | 2.8 (0.1) | 7.7 / 0 | cold+depths ×10, cold+depths+smokers ×8 |
| decent | arthropods | easy | 100 % | 2 | 3 / 2 | 4.2 | 3 (0) | 8.3 / 0 | cold+depths+smokers ×18, cold+depths+mud ×6 |
| decent | arthropods | medium | 33 % | 0.5 | 2.5 / 3 | 8.8 | 2.5 (0.1) | 8.9 / 0.3 | cold+depths ×16, cold+depths+smokers ×3 |
| decent | arthropods | hard | 29 % | 0.3 | 2.2 / 3 | 9.2 | 2.3 (0) | 8.7 / 0 | cold+depths ×13, cold+depths+mud ×5 |
| decent | sea | easy | 100 % | 2 | 3 / 2 | 4.1 | 3 (0) | 8 / 0.1 | cold+depths+smokers ×24 |
| decent | sea | medium | 67 % | 0.7 | 2.7 / 3 | 8.2 | 2.8 (0.1) | 8.8 / 0.2 | cold+depths+smokers ×11, cold+depths ×7 |
| decent | sea | hard | 42 % | 0.4 | 2.4 / 3 | 8.3 | 2.5 (0.2) | 8.6 / 0 | cold+smokers ×7, cold+smokers+mud ×7 |
| decent | micro | easy | 100 % | 2 | 3 / 2 | 4.2 | 3 (0) | 8 / 0 | cold+depths+smokers ×20, cold+depths+mud ×2 |
| decent | micro | medium | 42 % | 0.5 | 2.5 / 3 | 8.5 | 2.5 (0) | 8.9 / 0.3 | cold+depths ×8, cold+depths+smokers ×8 |
| decent | micro | hard | 46 % | 0.5 | 2.5 / 3 | 8.6 | 2.5 (0) | 8.8 / 0.1 | cold+depths ×11, cold+depths+smokers ×9 |
| lazy | arthropods | easy | 0 % | 0 | 0 / 2 | 4.2 | 0 (0) | 4.7 / 0 | none ×24 |
| lazy | arthropods | medium | 0 % | 0 | 0 / 3 | 8.8 | 0 (0) | 4.6 / 0 | none ×24 |
| lazy | arthropods | hard | 0 % | 0 | 0 / 3 | 9.2 | 0 (0) | 4.9 / 0 | none ×24 |
| lazy | sea | easy | 0 % | 0 | 1 / 2 | 4.1 | 1 (0) | 6.8 / 0 | depths ×24 |
| lazy | sea | medium | 0 % | 0 | 0.9 / 3 | 8.2 | 1 (0) | 5.9 / 0.1 | depths ×22, none ×2 |
| lazy | sea | hard | 0 % | 0 | 0.8 / 3 | 8.3 | 0.8 (0) | 6.2 / 0 | depths ×20, none ×4 |
| lazy | micro | easy | 0 % | 0 | 0 / 2 | 4.2 | 0 (0) | 4.7 / 0 | none ×24 |
| lazy | micro | medium | 0 % | 0 | 0 / 3 | 8.5 | 0 (0) | 4.6 / 0 | none ×24 |
| lazy | micro | hard | 0 % | 0 | 0 / 3 | 8.6 | 0 (0) | 4.9 / 0 | none ×24 |
| passive | arthropods | easy | 0 % | 0 | 0 / 2 | 5 | 0 (0) | 3.8 / 0 | none ×24 |
| passive | arthropods | medium | 0 % | 0 | 0 / 3 | 8.8 | 0 (0) | 3.8 / 0.1 | none ×24 |
| passive | arthropods | hard | 0 % | 0 | 0 / 3 | 9.2 | 0 (0) | 3.8 / 0 | none ×24 |
| passive | sea | easy | 0 % | 0 | 0 / 2 | 5 | 0 (0) | 3.8 / 0 | none ×24 |
| passive | sea | medium | 0 % | 0 | 0 / 3 | 8.2 | 0 (0) | 3.8 / 0 | none ×24 |
| passive | sea | hard | 0 % | 0 | 0 / 3 | 8.3 | 0 (0) | 3.8 / 0.1 | none ×24 |
| passive | micro | easy | 0 % | 0 | 0 / 2 | 5 | 0 (0) | 3.8 / 0 | none ×24 |
| passive | micro | medium | 0 % | 0 | 0 / 3 | 8.5 | 0 (0) | 3.8 / 0.1 | none ×24 |
| passive | micro | hard | 0 % | 0 | 0 / 3 | 8.6 | 0 (0) | 3.8 / 0 | none ×24 |

- Out of its range: good sea medium: win 63 % (the goal: 65 %–90 %)
- Out of its range: good sea hard: win 71 % (the goal: 15 %–60 %)
- Out of its range: good micro medium: win 50 % (the goal: 65 %–90 %)
- Out of its range: decent sea medium: win 67 % (the goal: 20 %–50 %)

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

### Session 10b: the middle of the chapter for the Sea Dwellers and the Microworld

The owner: "raise the Sea Dwellers and the Microworld to 70 % on Medium through the strength of the neutral groups in the middle of the chapter". After session 9b (neutral groups split into 2–4 stacks) the good bot fell from 83 / 75 % to 63 / 63 % there. 24 seeds move a rate by about ±10 %, so the choices below were made on 96 seeds (`--seeds 96 --tweak`), and the fights were read with `--log --fights` (48 seeds, compared with the commit before 9b).

Why they lost:

- **The Sea Dwellers: the Nitrogen guard on Medium.** 6 Wiwaxia now come as 1 or 2 stacks. The start army is still sure to win, so the good bot (and a child who sees "weaker") fights it on day 8–10 and loses 8 of 14 creatures (before 9b: 2.6 of 11). The cold site is still settled on day 14, but the depths on day 32–33 and the vents on day 39–41, at the very end; every lost game ends with cold + depths. On Hard the guard has 7 Wiwaxia, the army is not sure, so the bot waits and fights it on day 17 for 4 creatures; this is why the Sea Dwellers won about as often on Hard (57 %) as on Medium (59 %).
- **The Microworld: the jellyfish hunter.** The depths guard (6 sea scorpions) costs the Microworld about 40 of 85 creatures (the same as before 9b). The second hunter, 14 jellyfish, now split, then takes the small depths garrison: in 10 of 16 lost games the depths settlement was lost to it (hunter battles cost 16 creatures, before 9b 11.5).
- The sea cucumbers (the Chitin and Vitamin A guards) and comfort play no part: no profile fights those two guards, and every bot army is of one kingdom.

The data changed (old → new):

| What | Where | Old | New | Why |
|---|---|---|---|---|
| The Nitrogen guard | `gNitro` in `data/maps/ch1.js` | 6 Wiwaxia | 7 | the start army is no longer sure on day 8, so it waits for the Nests as on Hard; "a hard fight for the starting army, easy once the Nests have grown", as the map says of the middle |
| The jellyfish hunter (the second hunter of Medium for every kingdom) | `CHAPTERS[1].hunters` | 14 jellyfish | 12 | split since 9b it took the Microworld's depths settlement; 12 split are about what 14 in one stack were |
| The sea scorpion hunter (only the Sea Dwellers meet it: the Arthropods' own, `notFor` the Microworld) | `CHAPTERS[1].hunters` | 6 sea scorpions | 4 | the second step, below: the one middle-of-the-chapter group that moves the Sea Dwellers alone |

Tried (good bot, 96 seeds, Sea Medium / Sea Hard / Micro Medium / Micro Hard; the same 96 seeds without a change: 59 / 57 / 65 / 35 %):

| tweak | Sea M | Sea H | Micro M | Micro H |
|---|---|---|---|---|
| hunter 12 + Nitrogen 7 (chosen) | 65 % | 48 % | 76 % | 58 % |
| hunter 12 + Nitrogen 8 | 84 % | 61 % | 57 % | 40 % |
| hunter 12 + Nitrogen 8 + depths guard 5 | 83 % | 59 % | 55 % | 47 % |
| hunter 12 + vents guard 13 | 64 % | 73 % | 79 % | 50 % |
| hunter 12 + vents guard 14 | 60 % | 65 % | 80 % | 61 % |
| hunter 12 + a group under one whole `NEUTRAL_GROUP` stays one stack | 57 % | 17 % | 79 % | 50 % (Arthropods Medium 95 %) |

The vents guard (15 chasmataspis) helps the Sea Dwellers on Hard, not on Medium. Nitrogen 8 suits the Sea Dwellers (84 %) but not the Microworld: its bigger army is still sure, fights it and pays twice as much (7.5 creatures instead of 3.6), so its cold site comes on day 26 instead of 22. The depths guard 5 made no difference. A whole-group split threshold brings back the old near fights and breaks Sea Hard.

The second step: the Sea Dwellers alone. The Nitrogen guard and the hunter above left them at 65 % on Medium (96 seeds), and every map guard they face (Nitrogen, the depths, the vents) is the Microworld's too: `alt` is only what a kingdom meets when the guard is of its own creatures. The one group in the middle of the chapter that only the Sea Dwellers meet is the first hunter, 6 sea scorpions (from week 2; the Arthropods skip it as their own, the Microworld by `notFor`). Good bot, 96 seeds, Sea Medium / Sea Hard, on top of the first step (65 / 48 %):

| tweak | Sea M | Sea H |
|---|---|---|
| sea scorpion hunter 4 (chosen) | 70 % | 54 % |
| Nitrogen 8 for the Sea Dwellers only (would need a per-kingdom army field) | 84 % | — |

With 4 sea scorpions the hunter is "equal" (ratio 0.98, was 1.23 "stronger") for the start army of week 3: the bot meets it on its way to the depths and beats it for 2.6 creatures, and it no longer has to step off its way for the night. The effect is small (48 seeds: 4 games of 48 change, net +2), so the 96-seed rate is the one to read. Nitrogen 8 only for them reached more, but it needs a new per-kingdom army field in the map; the hunter is data that already exists.

Where it landed (the table above, seeds 1–24): good Medium 92 / 58 / 79 % (Arthropods / Sea / Microworld), Hard 46 / 50 / 58 %, Easy 100 %; decent Medium 21 / 71 / 21 %; lazy and passive 0 %. The Arthropods' and the Microworld's rows did not move with the second step (a Sea-only change). On 96 seeds the good Sea Dwellers win 70 % of Medium and 54 % of Hard; seeds 1–24 are an unlucky quarter for them (50 % before the second step, 65 % on 96). The battle-check curve still rises: near 0.43 / 0.33 / 0.53 < middle 0.55 / 0.58 / 0.64 < far < equator; the Master of the Era is never beaten at the start.

Open: decent Sea Dwellers on Medium won 71 % on seeds 1–24 (46 % before the second step), above their 20–50 % goal: the decent bot does not step off a hunter's way, so a weaker sea scorpion hunter helps it more than the good bot (5 sea scorpions may be the middle ground; not measured). The Microworld on Hard (58 %) is above 50 %, the Arthropods on Medium (92 %) just above 90 % (the first step's weaker jellyfish hunter; no cheap Arthropods-only change was tried).

### Session 10e: a new map every game, and a bot that reads it

Each game now deals the map's things to their slots by the seed (spec/adventure.md › The reshuffle), so the 24 seeds of the table are 24 maps. The first bot of 10e still walked a route written for the hand-made map (its site list and the order of the near guards), and on the new maps good Medium fell from 71 / 58 / 71 % (`--fixed`, 48 seeds) to 56 / 65 / 46 % (Arthropods / Sea / Microworld). Per-slot win rates showed no slot much worse than the others, so the gap was the route, not harder maps.

The bot now reads the placed map, as a child does: the cost of the way from the capital to every tile (the biomes never move) orders the settlement sites (0.6 × the days of the way to the site's guard, + 2 for a two-step site such as the Muddy Floor, + the old penalty for a guard it may not beat) and the near source guards (the source that gives phosphorus first, then the nearest); the guards come from the placed map; good also goes for a seen Sunken Carcass that gives the Leader a new level. Tried and left: the plain distance order (the Muddy Floor second: Arthropods 94 %, Microworld 35 %, and 42 / 81 / 8 % on the fixed map), any Sunken Carcass as a find (it took the near carcass as atoms on day 1 and lost the level later), the DNA link always by the capital (on 96 seeds the slot looked better, 68 % against 45 %, but with it fixed the rows did not move: 71 / 52 / 52 %).

Good and decent, 96 seeds a row, new maps against `--fixed` (the same bot):

| | Arthropods | Sea | Microworld |
|---|---|---|---|
| good Medium, new maps | 63 % | 57 % | 57 % |
| good Medium, fixed map | 65 % | 73 % | 34 % |
| good Hard, new maps | 40 % | 47 % | 38 % |
| good Hard, fixed map | 54 % | 55 % | 32 % |
| decent Medium, new maps | 38 % | 47 % | 35 % |
| decent Medium, fixed map | 31 % | 80 % | 41 % |
| decent Hard, new maps | 19 % | 30 % | 23 % |
| decent Hard, fixed map | 21 % | 21 % | 26 % |

Wins of good, all three kingdoms: Medium 170 of 288 on the new maps, 165 on the fixed map; Hard 119 and 136. So on Medium the new maps are as hard as the hand-made one for a bot that reads them, on Hard a little harder; both sit a little under the 65 % goal for good on Medium (the Sea Dwellers and the Microworld), which is balance (the third site, the Black Smokers, is often reached too late or taken by a hunter), not the reshuffle. Open: the fossil bed is dug less often than in 10d (24 seeds, Easy ★★★ 58–63 %, was 75–88 %; not traced yet).

### Session 10g: the middle of the chapter again, on the new maps

The owner, again: "Medium balance for the Sea Dwellers and the Microworld: raise them to 70 % through the strength of the neutral groups in the middle of the chapter". On the maps of session 10e the good bot won Medium on 63 / 57 / 57 % (Arthropods / Sea / Microworld, 96 seeds) and Hard on 40 / 47 / 38 %. 10b's Sea-only step (Nitrogen 8, 84 % on the old map) gave 50 % on the new maps, so every setup was measured again on 96 seeds (`--seeds 96 --tweak`; one rate moves by about ±5 % there).

Why they lose (`--log --fights`, 48 seeds, and a day hook that printed the army, the stock and the estimate against the vents' guard from day 29 on): every Medium game goes cold → depths → Black Smokers, and the lost ones end with cold + depths. The Black Smokers are reached last, on day 37–39 in a won game, and by then their guard has grown with the weeks (`NEUTRAL_GROWTH`) from 15 to 24–27 chasmataspis.

- **The Sea Dwellers**: only one creature of theirs lives in the vents, the starfish (Nest 2, `env`), and the depths take the same starfish. The bot hires `SETTLE_MIN` + 4 + the guard's loss of them; the Nest gives a week's growth on day 36, and when that is not enough the vents wait for a week the chapter does not have. Protein is often 0–2 in the last two weeks: the Nests are paid for with the nitrogen the bot has.
- **The Microworld**: the depths guard (6 sea scorpions, grown) costs it about 40 of 75–100 creatures and the vents guard 22–33; the jellyfish hunter (12, grown to 20) meets it on day 32–36, right after the depths settlement, for 9–16 creatures.
- Changes to one middle guard alone moved a rate by less than the noise: the bot's last week is set by the Nests, not by one fight.

The data changed (old → new):

| What | Where | Old | New | Why |
|---|---|---|---|---|
| A stack's count for one kingdom | `nFor: { kingdom: n }` on a stack of a map guard or a hunter, read in one place (`stackN` in `sim/state.js`, before the difficulty), checked by `tools/map-check.js` | — | new data field | a guard or hunter that all kingdoms meet can be weaker for one; `alt` applies only when the guard holds the player's own creatures |
| The Nitrogen guard | `gNitro` in `data/maps/ch1.js` | 7 Wiwaxia | 7, and 5 for the Sea Dwellers and the Microworld | their protein waits for this nitrogen; with 5 their start army beats it cheaply (the Arthropods keep 7) |
| The jellyfish hunter (the second hunter of Medium and Hard for every kingdom) | `CHAPTERS[1].hunters` | 12 jellyfish | 10, and 8 for the Microworld | it meets the Microworld on its way from the depths to the vents; 10 also lifts the Arthropods (63 → 73 %) |
| The vents guard for the Sea Dwellers and the Microworld | `gSmokers` in `data/maps/ch1.js` | 15 chasmataspis | 15, and 12 for the Sea Dwellers, 13 for the Microworld | the far guard of their third site, which the middle changes did not move enough; the Sea Dwellers' one vent settler, the starfish, comes from one Nest; the Microworld comes there after losing about 40 creatures at the depths guard (the second step, below) |

Tried (good bot, 96 seeds a row; the same seeds without a change: Arthropods 63 %, Sea 57 %, Microworld 57 % on Medium; 40 / 47 / 38 % on Hard):

| tweak | Arthropods M | Sea M | Micro M | Arthropods H | Sea H | Micro H |
|---|---|---|---|---|---|---|
| none (main after 10e) | 63 % | 57 % | 57 % | 40 % | 47 % | 38 % |
| Nitrogen 8 for the Sea Dwellers (10b's idea) | | 50 % | | | | |
| Nitrogen 6 for the Sea Dwellers | | 54 % | | | | |
| Nitrogen 6 for the Microworld | | | 57 % | | | |
| Nitrogen 4 for all | | 61 % | 60 % | | | |
| the DNA link 1 stromatoporoid for the Sea Dwellers | | 59 % | | | | |
| the Muddy Floor's guard (gMud1) 5 | 64 % | 58 % | 58 % | | | |
| gMud1 3 | | 59 % | 53 % | | | |
| gMud1 5 and its second guard (gMud2) 10 | | 57 % | 58 % | | | |
| jellyfish hunter 10 for the Microworld | | | 58 % | | | |
| jellyfish hunter 10 | 73 % | 57 % | 58 % | | | |
| jellyfish hunter 8 | | 56 % | 63 % | | | |
| the depths guard 5 (far) | | 53 % | 56 % | | | |
| the depths guard 5 for the Microworld | | | 56 % | | | |
| the vents guard 12 (far) | | 65 % | 55 % | | | |
| the vents guard 10 | | 64 % | 56 % | | | |
| good without the fossils (`--nofossils`, no data change) | | 55 % | 57 % | | | |
| the middle only: Nitrogen 5 for Sea and Micro, jellyfish 10 (8 for Micro) | | 60 % | 63 % | | | |
| the middle + the vents guard 12 for the Sea Dwellers (chosen) | 73 % | 71 % | 63 % | 49 % | 65 % | 41 % |
| the middle + the vents guard 13 for the Sea Dwellers | | 65 % | | | 58 % | |
| the chosen setup + the vents guard 12 for the Microworld | | | 64 % | | | 54 % |
| the chosen setup + the vents guard 13 for the Microworld (chosen, second step) | | | 66 % | | | 42 % |

So the middle of the chapter (the Nitrogen guard and the jellyfish hunter) gives the Microworld +6 and the Arthropods +10, but the Sea Dwellers only +3; the Sea Dwellers needed their third site's guard too (12 of 15). The Sea Dwellers on Hard go above the goal with it (65 %, the goal 25–55 %); 13 would give Medium 65 % and Hard 58 %, and Medium is the owner's goal, so 12 stays.

The second step, the Microworld alone: on top of the setup above (63 % Medium, 41 % Hard) the vents guard for the Microworld only. 12 gave 64 % / 54 %, 13 gave 66 % / 42 %; 13 is chosen (Medium as high within the noise, Hard well inside its goal). Neither reached the 68–72 % the coordinator asked for.

Where it landed: on 96 seeds good Medium 73 / 71 / 66 % (Arthropods / Sea / Microworld), Hard 49 / 65 / 42 % (was 63 / 57 / 57 % and 40 / 47 / 38 %). The table above (seeds 1–24): good Easy 100 %, Medium 83 / 63 / 50 %, Hard 54 / 71 / 54 %; decent Medium 33 / 67 / 42 %, Hard 29 / 42 / 46 %; lazy and passive 0 %. Seeds 1–24 are again an unlucky quarter for the Microworld on Medium (50 % there, 66 % on 96 seeds), and a lucky one on Hard (54 %, 42 % on 96). The battle-check curve still rises: near 0.43 / 0.33 / 0.52 < middle 0.55 / 0.58 / 0.59 < far 1.31 / 1.40 / 1.61 < equator 3.56 / 2.91 / 4.04.

Open: the Microworld stays a little under 70 % on Medium (66 % on 96 seeds): its losses are at the far guards (the depths 40 creatures, the vents 22–33), which grow with the weeks. The Sea Dwellers go above their goals on Hard (65 % on 96 seeds, the goal 25–55 %; accepted for now) and for decent on Medium (67 % on seeds 1–24, the goal 20–50 %): the vents guard 12 helps every Sea player. The bot's last week (it sometimes waits a week for 3 starfish, or walks off on an errand) belongs to the bot, not the balance, and was left alone.

<!-- bot ch2 -->

## The bot: chapter 2 to its end

Written by `node kingdoms-of-life/tools/bot.js --ch 2 --md` (24 seeds a row; the map of chapter 2 is the hand-made one). The profiles are chapter 1's, with the rules of chapter 2 (spec/chapter2.md › 13): two Leaders, one for each realm (the first, with the starting army, takes the water sites, the one hatched in the Incubator the land sites); the capital's garrison keeps 8 air-breathers first, so it counts for the Tidal Coast; a guard whose zone closes the way (a ford) is fought when sure; the Nest of the next site's settlers is built first; a land colony builds the Plant Meadow, and Roots when the Meadow is short of Water. lazy never evolves, passive never settles. The days are the average of the games that reached them (in brackets how many did, when not all).

| profile | kingdom | difficulty | win | stars | biomes / K | air-breathers at home, day | second Leader, day | first land colony, day | settled (lost to hunters) | battles won / lost | the catastrophe left life in |
|---|---|---|---|---|---|---|---|---|---|---|---|
| good | arthropods | easy | 100 % | 2 | 3.3 / 2 | 1 | 10 | 22.7 | 2.3 (0) | 11 / 0 | coast+forest+upland ×9, coast+forest+deepBasin ×6 |
| good | arthropods | medium | 83 % | 1 | 3 / 3 | 1 | 11.9 | 30.2 | 2 (0) | 8.4 / 0 | coast+forest+upland ×14, coast+forest+deepBasin+upland ×4 |
| good | arthropods | hard | 42 % | 0.4 | 2.4 / 3 | 1 | 14 | 35.5 | 1.4 (0) | 7.4 / 0.3 | coast+forest ×14, coast+forest+deepBasin ×9 |
| good | sea | easy | 100 % | 2 | 3.9 / 2 | 12 | 14.2 | 35 | 2.9 (0) | 9.2 / 0 | coast+deepBasin+swamp+forest ×17, coast+deepBasin+forest ×3 |
| good | sea | medium | 92 % | 1.5 | 3.5 / 3 | 13 | 17 | 32.9 (22) | 2.5 (0) | 8.6 / 0 | coast+swamp+forest+deepBasin ×11, coast+forest+swamp ×6 |
| good | sea | hard | 63 % | 0.7 | 2.7 / 3 | 14.4 | 21.3 | 37.3 (16) | 1.7 (0) | 7 / 0.1 | coast+swamp+forest ×9, coast+swamp ×4 |
| good | micro | easy | 100 % | 2 | 3.1 / 2 | 1 | 10 | 23.3 | 2.1 (0) | 6.8 / 0.1 | coast+swamp+forest ×20, coast+forest+upland+swamp ×2 |
| good | micro | medium | 83 % | 1.3 | 3.3 / 3 | 2 | 13 | 26.6 | 2.3 (0) | 9.2 / 0 | coast+forest+swamp+upland ×7, coast+forest+swamp ×5 |
| good | micro | hard | 67 % | 1 | 3 / 3 | 3 | 15 | 27 | 2 (0) | 7.6 / 0 | coast+forest ×8, coast+forest+swamp+upland ×8 |
| decent | arthropods | easy | 100 % | 2 | 3.2 / 2 | 1 | 9 | 32.1 | 2.2 (0) | 9 / 0.3 | coast+forest+upland ×14, coast+upland+forest ×5 |
| decent | arthropods | medium | 63 % | 0.6 | 2.6 / 3 | 1 | 11 | 35.8 (23) | 1.6 (0) | 8.9 / 0 | coast+forest+upland ×15, coast+forest ×8 |
| decent | arthropods | hard | 0 % | 0 | 1.3 / 3 | 1 | 13 | 40 (6) | 0.3 (0) | 5.5 / 0.1 | coast ×18, coast+forest ×6 |
| decent | sea | easy | 100 % | 2 | 3 / 2 | 12.6 | 9.5 | 33.8 | 2 (0) | 9 / 0 | coast+swamp+forest ×24 |
| decent | sea | medium | 42 % | 0.4 | 2.3 / 3 | 12 | 16.4 | 37.8 (22) | 1.3 (0) | 8.1 / 0.4 | coast+forest ×12, coast+swamp+forest ×7 |
| decent | sea | hard | 8 % | 0.1 | 1.9 / 3 | 14.6 | 19 | 39.7 (16) | 0.9 (0) | 7.7 / 0.1 | coast+forest ×14, coast ×5 |
| decent | micro | easy | 100 % | 2 | 3 / 2 | 1 | 9 | 23.3 | 2 (0) | 6 / 0 | coast+swamp+forest ×24 |
| decent | micro | medium | 100 % | 1.2 | 3.2 / 3 | 2 | 13 | 35.6 | 2.2 (0) | 8 / 0 | coast+swamp+forest ×20, coast+swamp+forest+upland ×4 |
| decent | micro | hard | 75 % | 0.8 | 2.8 / 3 | 3 | 17 | 37 (18) | 1.8 (0) | 7.3 / 0 | coast+swamp+forest ×18, coast+swamp ×6 |
| lazy | arthropods | easy | 0 % | 0 | 1 / 2 | 1 | 12 | — | 0 (0) | 1 / 0 | coast ×24 |
| lazy | arthropods | medium | 0 % | 0 | 1 / 3 | 1 | 13 | — | 0 (0) | 1 / 0 | coast ×24 |
| lazy | arthropods | hard | 0 % | 0 | 1 / 3 | 1 | 17 | — | 0 (0) | 1 / 0 | coast ×24 |
| lazy | sea | easy | 0 % | 0 | 0.8 / 2 | — | 11 | — | 1 (0) | 3.1 / 0 | deepBasin ×20, none ×4 |
| lazy | sea | medium | 0 % | 0 | 0 / 3 | — | 11 | — | 0 (0) | 1 / 0 | none ×24 |
| lazy | sea | hard | 0 % | 0 | 0 / 3 | — | 13 | — | 0 (0) | 1 / 0 | none ×24 |
| lazy | micro | easy | 0 % | 0 | 1 / 2 | — | 10.9 | — | 1 (0) | 4.1 / 0 | swamp ×23, none ×1 |
| lazy | micro | medium | 0 % | 0 | 0 / 3 | — | 11 | — | 0 (0) | 1 / 0 | none ×24 |
| lazy | micro | hard | 0 % | 0 | 0 / 3 | — | 13 | — | 0 (0) | 1 / 0 | none ×24 |
| passive | arthropods | easy | 0 % | 0 | 1 / 2 | 1 | — | — | 0 (0) | 1 / 0 | coast ×24 |
| passive | arthropods | medium | 0 % | 0 | 1 / 3 | 1 | — | — | 0 (0) | 1 / 0 | coast ×24 |
| passive | arthropods | hard | 0 % | 0 | 1 / 3 | 1 | — | — | 0 (0) | 1 / 0 | coast ×24 |
| passive | sea | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 (0) | 1 / 0 | none ×24 |
| passive | sea | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 (0) | 1 / 0 | none ×24 |
| passive | sea | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 (0) | 1 / 0 | none ×24 |
| passive | micro | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 (0) | 1 / 0 | none ×24 |
| passive | micro | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 (0) | 1 / 0 | none ×24 |
| passive | micro | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 (0) | 1 / 0 | none ×24 |

- Out of its range: good sea medium: win 92 % (the goal: 65 %–90 %)
- Out of its range: good sea hard: win 63 % (the goal: 15 %–60 %)
- Out of its range: good micro hard: win 67 % (the goal: 15 %–60 %)
- Out of its range: decent arthropods medium: win 63 % (the goal: 20 %–50 %)
- Out of its range: decent micro medium: win 100 % (the goal: 20 %–50 %)

<!-- bot ch2 end -->

### Session 11g: the bot of chapter 2, and why the prices were not tuned yet

The bot learned the rules of chapter 2 (spec/chapter2.md › 13 and "11g as built"); chapter 1's rows above are the same as before it (24 seeds, compared row by row). Two data changes:

| What | Where | Old | New | Why |
|---|---|---|---|---|
| River Silt's nitrogen | `SOURCE_KINDS.riverSilt.extra` | 2 N | 4 N | chapter 2 is short of nitrogen: the stock held 0–8 N all game (Phosphorus piled up to 150), the Protein Factory and the Gene Vault waited on it |
| Eurypterus | `UNITS.eurypterus.tol` | 💧 ◌ | 💧 | the reach table (5.2) gives ◌ with the Mixopterus (level 4); with the base form the lazy Arthropods (who never evolve) won 42 % of Easy games on the coast and in the Swamp |

What is still out of range, and why the prices of chapter 2 were left alone: the decent profile plays the Arthropods and the Microworld better than the good one (decent Arthropods Medium 100 %, good 92 %; Hard 50 % against 0 %). The good bot's extra care (the near guard first, the Sugar kept for the next building, the fossil errands of the land Leader) costs it the days the land colonies need, and small changes of its order flip whole seeds. Raising the Microworld's land prices (lichen 2 → 2.6, soil bacteria 0.8 → 1.1, 12 seeds) cut good Medium from 92 % to 42 % and left decent at 100 %; good with `--nofossils` lost every Medium game of 12. So the table measures the bot as much as the game, and the numbers of chapter 2 wait until the good profile is the stronger one. The Sea Dwellers are inside their ranges for good (83 % Medium, 46 % Hard); decent Sea Dwellers win 13 % of Medium (most likely because their air-breathers come late, day 13–15: the Tiktaalik Nest is level 3; not traced yet).

The mistakes of chapter 2 (below, `mistakes-check --ch 2`) are all won on Easy. Two cost Medium much and the game says nothing about them before the loss: no air-breathers at home (the Arthropods 17 % instead of 83 %) and no land colony before day 35 (the Arthropods 0 %): the threat card on days 20 and 30 has no warning line, the HUD's counter "· 🐾 n" is the only sign. For 11f: a mentor's warning when the capital's garrison has fewer than `SETTLE_MIN` air-breathers, and when no land colony stands by pulse 1.

### Session 11g2: the profiles of chapter 2 put in order, then the days and the guards

**Why decent beat good.** Traced game by game (`--log --fights` and a day hook that printed both Leaders, their armies, the stock and the bot's targets): the good bot's land Leader studied fossils and ran errands while the land colonies waited; good fought a side goal only when cheap (< 0.6 of the army lost), so the nitrogen and carbon sources (the Soil Bacteria, the Plant Litter, the Limestone) waited all game and N stayed at 3 from day 15 to 35; a side goal not beaten in 8 days was dropped for good; its water Leader hired settlers for a far guard it never fought (the Arthropods' 45 gerastids at home for 20 days) while the land Leader waited; and the second Leader waited 17 days for its price, which the settlers' hiring ate each morning (the Sea Dwellers hatched it on day 28).

**Why decent Sea Dwellers won 13 % of Medium.** Their second Leader hatched on day 23 (the Incubator's 120 C on a start of 80 C, then the Leader's 20 Sugar and 20 Protein), so the forest colony came on day 40–44; the water Leader lost most of its army at the Limestone guard (est. 0.70, 17 of 23 lost) and to the shark hunter on its way, and reached the Swamp in the last week; in some games it walked into the river towards a ford guard it would not fight and stood in that guard's zone to the end (no way home, no way on).

**The bot's changes (chapter 2 blocks only; chapter 1's rows are the same).** good: no fossil and no errand for the land Leader (the fossil bed only on a short detour); a side goal and a site's guard fought when sure with a margin (`sureCh2`: the estimate's losses under 0.8; a near-draw was lost one time in three); a side goal not sure yet goes to the end of the list; the second Leader's price is kept while it waits to hatch; the water Leader hires nothing while the land Leader waits for its settlers or is not yet sure of its site's guard; "the strongest" are hired only of the Leader's own realm; the days a site's guard is too strong go to a side goal. Both profiles: a ford guard is walked to only when it will be fought; a Leader caught in a guard's zone with no way out fights it when it wins more often than not. decent stays the plain plan (cheap guards, no margin of settlers, hires everything).

With the bot alone (24 seeds, the data of 11g): good Medium 96 / 100 / 92 %, Hard 63 / 96 / 100 % (Arthropods / Sea / Microworld); decent Medium 100 / 17 / 100 %. Good is now the stronger profile on the Sea Dwellers and level on the others, and the chapter was far too easy for both: the days went down (spec/chapter2.md › 11: "if the bot shows spare weeks, the days go down, not the map").

**The data changed (old → new):**

| What | Where | Old | New | Why |
|---|---|---|---|---|
| Days before pulse 1 / the end, Medium and Hard | `CHAPTERS[2].cat` (`days`, `pulses`) | 28 / 49 (pulse 1 on day 29) | 24 / 42 (day 25) | spare weeks: good won 92–100 % of Medium; Easy stays 35 / 63 |
| The Leader Incubator in chapter 2 | `CHAPTERS[2].prices` (new data field, read by `sim/colony.js` `buildCost`) | 20 🍬 120 C | 20 🍬 60 C | the 11h playtest: it is the goal line's first step, and the start has 80 C (56 on Hard); the second Leader came on day 23–28. A cheaper Incubator rather than a bigger start: the start's carbon would also buy the Gene Vault and the Nests sooner |
| The Forest's and the Upland's first guards, the Forest's second guard, for the Arthropods | `gForest1`, `gForest2` (alt), `gUpland1` in `data/maps/ch2.js` (`nFor`) | 14 springtails + 4 centipedes; 14; 16 centipedes | 11 + 3; 11; 13 | all three Arthropod biomes are on land, settled by one Leader one after another |
| The first Swamp guard | `gSwamp1` | 8 bothriolepids | 8, 6 for the Sea Dwellers, 10 for the Microworld | the Sea Dwellers' water Leader settles there with Tiktaalik; the Microworld's bacteria took it with any army |
| The Limestone guard for the Sea Dwellers | `gLime` | 5 jellyfish + 3 sea cucumbers | 3 + 2 | decent lost most of its army there on day 16 |
| The shark hunter for the Sea Dwellers | `CHAPTERS[2].hunters` | 5 Stethacanthus | 5, 4 for the Sea Dwellers | it met the Sea Dwellers' water Leader on its way to the Swamp |

Tried (good Medium / good Hard / decent Medium, Arthropods; Sea; Microworld):

| setup | seeds | Arthropods | Sea | Microworld |
|---|---|---|---|---|
| 11g as it was | 24 | 92 / 0 / 100 | 83 / 46 / 13 | 100 / 75 / 100 |
| the bot's changes, the data of 11g | 24 | 96 / 63 / 100 | 100 / 96 / 17 | 92 / 100 / 100 |
| + 42 days | 24 | 71 / 38 / 25 | 67 / 25 / 0 | 92 / 100 / 83 |
| 45 days instead of 42 | 24 | 83 / 25 / 96 | 83 / 83 / 8 | 75 / 100 / 100 |
| 42 days, the Arthropods' land guards × 0.8, the Microworld's land and Swamp guards × 1.5, the Sea's three | 48 | 69 / 50 / 44 | 73 / 48 / 10 | 44 / 100 / 96 |
| the same, the Microworld's Swamp × 1.3 only, the water Leader not held for the land Leader's guard | 48 | 65 / 33 / 44 | 83 / 13 / 10 | 77 / 98 / 100 |
| the same, held again | 48 | 69 / 50 / 44 | 73 / 48 / 10 | 69 / 98 / 100 |
| + the Microworld's Forest and Upland guards × 1.25 | 48 | | | 54 / 98 / 100 |
| + the Incubator 60 C (chosen) | 48 | 88 / 35 / 81 | 100 / 56 / 40 | 83 / 100 / 98 |
| the chosen + 40 days | 48 | 75 / 96 / 46 | 100 / 58 / 31 | 75 / 98 / 98 |

Where it landed (48 seeds): good Medium 88 / 100 / 83 %, Hard 35 / 56 / 100 %, decent Medium 81 / 40 / 98 %; good ≥ decent on every row. Inside the goals: good Medium for the Arthropods and the Microworld, good Hard for the Arthropods (and the Sea Dwellers at its edge), decent Medium for the Sea Dwellers. Out of them: decent Arthropods and Microworld on Medium (81 %, 98 %), good Sea Dwellers on Medium (100 %), good Microworld on Hard (100 %).

**Not reached, and why.** (1) The decent Microworld wins almost always: its bacteria cost 0.6 🍬, so the plain plan "hire everything" gives armies of 50–75 that take every guard on the last days (the bot fights a sure guard in the last 10 days); every lever that touched it cut good first (the Microworld's guards × 1.5: good 44 %, decent 96 %). (2) The Microworld and the Arthropods (at 40 days) win Hard more often than Medium: at Hard the weaker start keeps the good bot from the early near fights (the ford, the Limestone) whose losses slow it on Medium; the bot, not the balance. (3) The rates jump with the days (Arthropods Hard 35 % at 42 days, 96 % at 40): the map is hand-made and decent plays the same game on every seed, so one day moves a whole row. Next: the spec's third hunter on Expert (chapter2.md › 11, not built: Hard has 2 as Medium), and a price step for the Microworld's cheapest creatures, both to be measured against this bot.

The table of `bot.js --ch 2 --md` above (24 seeds, the chosen data): good Medium 83 / 100 / 88 %, Hard 29 / 63 / 100 %; decent Medium 83 / 33 / 96 %, Hard 4 / 4 / 42 %; Easy 100 % for both, lazy and passive 0 %. With 24 seeds a row moves by 10–15 points against the 48 above. The good bot's land Leader dug the fossil bed in no game (only on a short detour, and none was short).

**The two warnings, checked** (`mistakes-check.js --ch 2`, the part "Mistakes of chapter 2" below): after noAirHome the mentor's `airHome` and the threat card's line "…lives on only with 8 creatures that live in 🐾 in its garrison: now 0"; after landLate the threat card's line "No colony on land yet…" on day 30 and the mentor's `noLand`. The column "after it" of chapter 2 lists first what the game says after this mistake only, before the hints every game gets.

### Session 11j: chapter 2's balance again — Sugar at the start, dearer bacteria, the third hunter

Where 11g2 left it (48 seeds; Arthropods / Sea / Microworld): good Medium 88 / 100 / 83 %, Hard 35 / 56 / 100 %, decent Medium 81 / 40 / 98 %. Out: decent Arthropods and Microworld on Medium, good Sea Dwellers on Medium, good Microworld on Hard. Open from the playtests: the first week is short of Sugar, nitrogen runs out once the Upwelling is lost, the Microworld's first land colony on day 21 (the goal about day 14).

**The data changed (old → new):**

| What | Where | Old | New | Why |
|---|---|---|---|---|
| Sugar at the start (Scientist; × 1.5 / × 0.7 on the other two) | `CHAPTERS[2].start.stock.sugar` | 30 | 35 | the 11h playtest: the Incubator (20 🍬), the second Leader (20 🍬) and the Gene Vault (15 🍬) waited on Sugar from day 1 to day 8. The second Leader now hatches about a day sooner (Arthropods 12 → 11, Microworld 15 → 13), the good Microworld's first land colony comes on day 26–27 (was 32). 40 and 45 were tried: every good row then won 92–100 % (below) |
| The Microworld's bacteria in chapter 2 | `CHAPTERS[2].unitCosts` (new data field, `unitPrice` in sim/state.js; the Nests, the dwellings, their cards, the Evolution table and the bot read it) | bacterium 0.6 🍬 0.6 💪, soil bacterium 0.8 | 0.8, soil bacterium 1.05 (× DEV_COST_MULT, data-check) | "hire everything" made armies of 50–75 out of the cheapest creatures of the game. Chapter 1's price stays 0.6: `UNITS[u].cost` is not changed, and Marine Snow, joining and the battle read the body's own cost |
| The first Swamp guard for the Microworld | `gSwamp1` `nFor.micro` in `data/maps/ch2.js` | 10 bothriolepids | 16 | with Sugar 35 the good Microworld won 92–96 % of Medium; 16 brings it back (83 % on 24 seeds) and Hard from 100 % to 67–83 % |
| Hunters on Expert | `CHAPTERS[2].hunterCount` (new data field, read by `newGame`) | 2 (`DIFFICULTY.hard.hunters`) | 3 | spec/chapter2.md › 11. The third is the climatius shoal (water) for the Arthropods and the Microworld, the trigonotarbids (land) for the Sea Dwellers. It changed no bot game (24 seeds × 3 kingdoms gave the same rows to the seed): it starts in a far corner and its range (10 steps) reaches none of the bot's sources or colonies. A child who walks to that corner meets it |

The bot is not changed: no profile played clearly wrong in the logs read (good and decent, 2 seeds of each kingdom on Medium and Hard, `--log --fights`).

**Tried** (24 seeds unless said; good Medium / good Hard / decent Medium):

| setup | Arthropods | Sea | Microworld |
|---|---|---|---|
| 11g2 as it was (48 seeds) | 88 / 35 / 81 | 100 / 56 / 40 | 83 / 100 / 98 |
| the third hunter on Hard | — / 29 / — (as before, to the seed) | — / 63 / — (the same) | — / 100 / — (the same) |
| the Microworld's bacteria 0.8 (soil 1.05) | | | 75 / 83 / 79 |
| the bacteria 0.7 (soil 0.9) | | | 88 / 83 / 96 |
| the Arthropods' Upland guard 16 (was 13) | 79 / 29 / 67 | | |
| the Arthropods' Upland guard 18 | 71 / 29 / 58 | | |
| the Arthropods' Upland guard 20 | 63 / 29 / 50 | | |
| the Arthropods' first Forest guard 14 + 4 (was 11 + 3) | 88 / 38 / 83 | | |
| the bacteria 0.8 + the Microworld's Swamp guard 12 | | | 92 / 100 / 100 |
| Sugar 45 | 92 / 83 / 0 | 100 / 79 / 46 | 96 / — / 88 |
| Sugar 45 + the bacteria 0.8 | | | 96 / 67 / 58 |
| Sugar 45 + the bacteria 1.0 (soil 1.3) | | | 100 / 67 / 100 |
| Sugar 45 + the Sea Dwellers' Swamp guard 8 (was 6) | | 100 / 83 / 58 | |
| Sugar 45 + the shark hunter 5 for the Sea Dwellers (was 4) | | 100 / 71 / 58 | |
| Sugar 40 | 100 / 71 / 0 | 100 / 54 / 33 | 92 / 100 / 96 |
| Sugar 35 + the bacteria 0.8 | 83 / 42 / 63 | 92 / 63 / 42 | 92 / 100 / 100 |
| the same + River Silt 6 N (was 4) | 88 / 38 / 21 | 100 / 71 / 46 | 54 / 79 / 100 |
| Sugar 35 + the bacteria 0.8, 48 seeds | 90 / 48 / 52 | 96 / 73 / 31 | 96 / 100 / 100 |
| + the Microworld's Swamp guard 16 (chosen) | | | 83 / 83 / 100 |
| the chosen setup, 48 seeds | 90 / 48 / 52 | 96 / 73 / 31 | 92 / 77 / 100 |
| + the Microworld's Swamp guard 20 | | | 58 / 96 / 100 |
| + the first ford guard 14 for the Microworld (was 8) | | | 92 / 83 / 100 |

(The Swamp guard of the Microworld does not touch the other two kingdoms, so their 48-seed rows are those of "Sugar 35 + the bacteria 0.8".)

**Where it landed.** On 48 seeds good Medium 90 / 96 / 92 %, Hard 48 / 73 / 77 %, decent Medium 52 / 31 / 100 % (was 88 / 100 / 83, 35 / 56 / 100 and 81 / 40 / 98). The table of `bot.js --ch 2 --md` above (24 seeds): good Medium 83 / 92 / 83 %, Hard 42 / 63 / 67 %; decent Medium 63 / 42 / 100 %; Easy 100 % for good and decent, lazy and passive 0 %. Chapter 1's table is the same, row by row. good ≥ decent on every Medium row but the Microworld's. Inside the goals now: good Medium for the Arthropods (and the Microworld on 24 seeds; 92 % on 48, at the edge), good Hard for the Arthropods, decent Medium for the Sea Dwellers. Nearer than before: decent Arthropods (81 → 52 % on 48 seeds, 63 % on 24), good Sea Dwellers on Medium (100 → 92–96 %), good Microworld on Hard (100 → 67–77 %), and Hard is now harder than Medium for every kingdom. Further out: good Sea Dwellers on Hard (56 → 63–73 %).

**Still out, and why.**
- **The decent Microworld wins every Medium game** (100 %). Its water Leader hires every Nest each morning and goes up the river with 40–50 creatures; the first ford guard (8 centipedes) and the Swamp guard (est. 0.27 even at 16 bothriolepids) cost it a few, it settles the Swamp on day 29–31 and the Forest on day 32. No lever tried moved it: the price (0.8 or 1.0), the Swamp guard (12, 16, 20) and the ford guard (14) all cut good first. What would: a Nest that grows slower in chapter 2 for the Microworld (growth, not the price, sets the size of a "hire everything" army), or a guard on the river way that a bacteria army cannot beat; both are the next balance session's, and need a per-chapter growth field.
- **The good Sea Dwellers win 92–96 % of Medium and 63–73 % of Hard.** They end with 3.6 biomes of 3 (the Deep Basin on top of K), and every Sea lever tried (the Swamp guard 8, the shark 5) left Medium at 100 %; the Sugar at the start lifted their Hard. The Sea Dwellers' guards were lowered in 11g2 so that decent could reach 40 %; raising them back costs decent first.
- **decent Arthropods** sit on a knife edge: they found the Forest on day 35–36 and the Upland on day 40–41, so one day more or less flips whole rows (Sugar 40 or 45: 0 %; 30: 81 %; 35: 52–63 %).
- **Nitrogen after the Upwelling** is not changed: the shark hunter takes the Upwelling back about day 10–12 (in the bot's games too: N 2–10 from day 15 on, P piles up to 100), and River Silt with 6 N instead of 4 cut the good Microworld from 92 to 54 % (24 seeds; the good bot spends the nitrogen on Nests before the land colony). The playtest's way out stays the advice "Capture the Upwelling". A per-chapter amount of a source (an object's own `amount` on the map) is the way to try it next, measured together with the decent Microworld.
- **The Microworld's first land colony** comes on day 26–27 for good (was 32), not day 14: the land Leader hatches on day 13 and needs 8 lichens.

<!-- bot ch3 -->

## The bot: chapter 3 to its end

Written by `node kingdoms-of-life/tools/bot.js --ch 3 --md` (24 seeds a row; each seed plays its own reshuffled map of chapter 3). The profiles are chapter 2's, with the rules of chapter 3 (spec/chapter3.md › 13): the capital's garrison keeps 8 creatures that live in the dried swamp (🐾 ☀) first — the Nest of the egg or the seed first, its variant before any other —, so the capital counts for the Coal Swamp after pulse 1; the near goals are the Peat, the Upwelling and the coal blueprint; a guard that dies at pulse 1 by itself is fought only when cheap; the Peat Bog is built when a Nest waits for O₂, paused when C is short or O₂ nears 30 %; a Leader steps out of a marked fire patch; good raises its first land settlement to a town after pulse 1. Flora's rooted stacks stay in the garrison. lazy never evolves, passive never settles, swampy never leaves the swamp and never evolves (it must lose). "top O₂": the game's highest planet O₂, the average (the highest of all the games). The days are the average of the games that reached them (in brackets how many did, when not all).

| profile | kingdom | difficulty | win | stars | biomes / K | 🐾 ☀ at home, day | second Leader, day | first land colony, day | Peat Bog, day | top O₂ (highest) | settled (lost to hunters) | battles won / lost | the catastrophe left life in |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| good | arthropods | easy | 100 % | 2 | 3.1 / 2 | 3 | 12.2 | 29.8 | 9 | 29 (30) | 2.1 (0) | 6.8 / 0 | coalSwamp+southForest+deepOcean ×18, coalSwamp+southForest+deepOcean+upland3 ×3; town in 1, day 52 |
| good | arthropods | medium | 75 % | 0.8 | 2.8 / 3 | 5 | 14.3 | 31.8 | 13.7 (3) | 25.5 (25.9) | 1.8 (0) | 4.9 / 0.1 | coalSwamp+southForest+deepOcean ×13, coalSwamp+deepOcean+southForest ×5 |
| good | arthropods | hard | 83 % | 0.8 | 2.8 / 3 | 6.8 | 16.1 | 34.1 | — | 25.3 (25.6) | 1.8 (0) | 5 / 0 | coalSwamp+southForest+deepOcean ×20, coalSwamp+southForest ×4 |
| good | sea | easy | 100 % | 2.1 | 3.7 / 2 | 12.3 | 15 | 38.9 (21) | 14.2 | 27.5 (29.9) | 2.7 (0) | 8 / 0 | coalSwamp+coldSea+deepOcean+southForest ×14, coalSwamp+coldSea+deepOcean ×3; town in 10, day 50.2 |
| good | sea | medium | 79 % | 1 | 3 / 3 | 11.3 | 17.4 | 44.1 (14) | 21.6 (7) | 24.5 (24.7) | 2 (0) | 6.4 / 0 | coalSwamp+coldSea+deepOcean ×6, coalSwamp+coldSea+deepOcean+southForest ×5 |
| good | sea | hard | 50 % | 0.5 | 2.5 / 3 | 13.6 | 19.3 | 44.9 (9) | 22 (2) | 24.5 (24.6) | 1.5 (0) | 4.6 / 0 | coalSwamp+coldSea ×7, coalSwamp+coldSea+deepOcean ×5 |
| good | micro | easy | 100 % | 2.2 | 3.1 / 2 | 8.2 | 10 | 20.1 | — | 31 (33.7) | 2.1 (0) | 6.9 / 0 | coalSwamp+southForest+deepOcean ×18, coalSwamp+southForest+deepOcean+upland3 ×3; town in 8, day 38.1 |
| good | micro | medium | 100 % | 1.4 | 3.3 / 3 | 4.3 | 12.9 | 26.1 | — | 26.3 (26.7) | 2.4 (0) | 6.6 / 0 | coalSwamp+southForest+deepOcean ×16, coalSwamp+southForest+deepOcean+upland3 ×7; town in 12, day 35.8 |
| good | micro | hard | 96 % | 1.2 | 3.2 / 3 | 6.3 | 14.8 | 30 | — | 25.8 (26.2) | 2.3 (0.1) | 5.9 / 0 | coalSwamp+southForest+deepOcean ×18, coalSwamp+southForest+deepOcean+upland3 ×5; town in 12, day 42.8 |
| good | flora | easy | 100 % | 2.1 | 3 / 2 | 9 | 8 | 28.6 | — | 29.2 (30.5) | 2.2 (0) | 9 / 0 | coalSwamp+upland3+southForest ×13, coalSwamp+southForest+upland3 ×10; town in 9, day 43.6 |
| good | flora | medium | 92 % | 1.9 | 3.3 / 3 | 9.5 | 9.6 | 33.3 | — | 26.3 (27.3) | 2.4 (0) | 7.2 / 0 | coalSwamp+coldSea+southForest ×8, coalSwamp+coldSea+southForest+upland3 ×4; town in 11, day 42.4 |
| good | flora | hard | 67 % | 1.1 | 2.9 / 3 | 6.1 | 11.2 | 27.3 | — | 25.8 (26.4) | 2.1 (0) | 5.1 / 0 | coalSwamp+southForest+coldSea ×6, coalSwamp+southForest ×6; town in 6, day 47.2 |
| decent | arthropods | easy | 100 % | 1.9 | 2.9 / 2 | 3 | 12 | 35.8 | 14.7 | 27.5 (29.5) | 1.9 (0) | 6.5 / 0.4 | coalSwamp+southForest+upland3 ×19, coalSwamp+southForest ×3 |
| decent | arthropods | medium | 38 % | 0.4 | 2.3 / 3 | 7 | 13.3 | 36.9 (23) | — | 25.1 (25.7) | 1.5 (0.2) | 4.6 / 0.3 | coalSwamp+southForest ×14, coalSwamp+southForest+deepOcean ×6 |
| decent | arthropods | hard | 0 % | 0 | 2 / 3 | 8.7 | 15.7 | 40.6 | — | 25 (25.2) | 1 (0) | 3.4 / 0 | coalSwamp+southForest ×24 |
| decent | sea | easy | 100 % | 2 | 3.1 / 2 | 12.1 | 19.4 | 35.3 | 15.3 | 27.7 (29) | 2.1 (0) | 8.1 / 0.2 | coalSwamp+southForest+deepOcean ×10, coalSwamp+southForest+coldSea ×7 |
| decent | sea | medium | 29 % | 0.3 | 2 / 3 | 13.5 | 22.1 | 43.5 (15) | — | 24.7 (24.8) | 1 (0) | 5.5 / 0.7 | coalSwamp+southForest ×8, coalSwamp ×6 |
| decent | sea | hard | 21 % | 0.2 | 2.2 / 3 | 15.5 | 26.2 | 44.9 (18) | — | 24.7 (24.8) | 1.2 (0) | 5.2 / 0.3 | coalSwamp+southForest ×13, coalSwamp+coldSea ×5 |
| decent | micro | easy | 100 % | 2 | 3.1 / 2 | 8 | 8 | 29.8 | — | 28.7 (29.9) | 2.1 (0) | 9.1 / 0.2 | coalSwamp+southForest+upland3 ×13, coalSwamp+southForest+deepOcean ×8 |
| decent | micro | medium | 46 % | 0.5 | 2.2 / 3 | 6 | 13 | 43.4 (18) | — | 24.8 (25.3) | 1.2 (0) | 5.8 / 0.2 | coalSwamp+southForest+deepOcean ×9, coalSwamp ×6 |
| decent | micro | hard | 0 % | 0 | 1.5 / 3 | 8 | 14 | 44.5 (12) | — | 24.8 (25.1) | 0.5 (0) | 4 / 0.1 | coalSwamp+southForest ×12, coalSwamp ×12 |
| decent | flora | easy | 100 % | 2 | 3 / 2 | 9 | 7 | 17.8 | — | 29.2 (30.7) | 2 (0) | 7.4 / 0 | coalSwamp+southForest+upland3 ×24 |
| decent | flora | medium | 88 % | 0.9 | 2.9 / 3 | 9.7 | 8 | 46.6 (21) | — | 25.3 (25.6) | 1.9 (0) | 6.4 / 0 | coalSwamp+coldSea+southForest ×15, coalSwamp+coldSea+upland3 ×5 |
| decent | flora | hard | 96 % | 1 | 3 / 3 | 9 | 12 | 41.8 | — | 25.3 (25.5) | 2.2 (0) | 4.9 / 0 | coalSwamp+southForest+coldSea ×16, coalSwamp+coldSea+upland3 ×5 |
| lazy | arthropods | easy | 0 % | 0 | 0 / 2 | — | 10 | — | 8 | 30.2 (30.2) | 0 (0) | 1 / 0 | none ×24 |
| lazy | arthropods | medium | 0 % | 0 | 0 / 3 | — | 11 | — | — | 27 (27) | 0 (0) | 0 / 0 | none ×24 |
| lazy | arthropods | hard | 0 % | 0 | 0 / 3 | — | 15 | — | — | 26.8 (26.9) | 0 (0) | 0 / 0 | none ×24 |
| lazy | sea | easy | 0 % | 0 | 0 / 2 | — | 13 | — | 8 | 29.8 (29.8) | 0 (0) | 1 / 0 | none ×24 |
| lazy | sea | medium | 0 % | 0 | 0 / 3 | — | 13 | — | — | 27.3 (27.3) | 0 (0) | 0 / 0 | none ×24 |
| lazy | sea | hard | 0 % | 0 | 0 / 3 | — | 14 | — | — | 27.4 (27.4) | 0 (0) | 0 / 0 | none ×24 |
| lazy | micro | easy | 0 % | 0 | 0 / 2 | — | 11 | — | — | 30.4 (30.4) | 0 (0) | 1 / 0 | none ×24 |
| lazy | micro | medium | 0 % | 0 | 0 / 3 | — | 13 | — | — | 27.3 (27.3) | 0 (0) | 0 / 0 | none ×24 |
| lazy | micro | hard | 0 % | 0 | 0 / 3 | — | 15 | — | — | 27.1 (27.1) | 0 (0) | 0 / 0 | none ×24 |
| lazy | flora | easy | 0 % | 0 | 0 / 2 | — | 7 | — | — | 30.4 (30.4) | 0 (0) | 0 / 0 | none ×24 |
| lazy | flora | medium | 0 % | 0 | 0 / 3 | — | 10 | — | — | 28.2 (28.2) | 0 (0) | 0 / 0 | none ×24 |
| lazy | flora | hard | 0 % | 0 | 0 / 3 | — | 13 | — | — | 28 (28) | 0 (0) | 0 / 0 | none ×24 |
| passive | arthropods | easy | 0 % | 0 | 0 / 2 | — | — | — | — | 30.9 (30.9) | 0 (0) | 1 / 0 | none ×24 |
| passive | arthropods | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 28 (28) | 0 (0) | 0 / 0 | none ×24 |
| passive | arthropods | hard | 0 % | 0 | 0 / 3 | — | — | — | — | 27.8 (27.8) | 0 (0) | 0 / 0 | none ×24 |
| passive | sea | easy | 0 % | 0 | 0 / 2 | — | — | — | — | 30.2 (30.2) | 0 (0) | 1 / 0 | none ×24 |
| passive | sea | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 28 (28) | 0 (0) | 0 / 0 | none ×24 |
| passive | sea | hard | 0 % | 0 | 0 / 3 | — | — | — | — | 27.9 (27.9) | 0 (0) | 0 / 0 | none ×24 |
| passive | micro | easy | 0 % | 0 | 0 / 2 | — | — | — | — | 30.7 (30.7) | 0 (0) | 1 / 0 | none ×24 |
| passive | micro | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 28 (28) | 0 (0) | 0 / 0 | none ×24 |
| passive | micro | hard | 0 % | 0 | 0 / 3 | — | — | — | — | 27.8 (27.8) | 0 (0) | 0 / 0 | none ×24 |
| passive | flora | easy | 0 % | 0 | 0 / 2 | — | — | — | — | 31.1 (31.1) | 0 (0) | 0 / 0 | none ×24 |
| passive | flora | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 28.7 (28.7) | 0 (0) | 0 / 0 | none ×24 |
| passive | flora | hard | 0 % | 0 | 0 / 3 | — | — | — | — | 28.5 (28.5) | 0 (0) | 0 / 0 | none ×24 |
| swampy | arthropods | easy | 0 % | 0 | 0 / 2 | — | — | — | — | 29.2 (29.2) | 1 (0) | 2 / 0 | none ×24 |
| swampy | arthropods | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 26.1 (26.1) | 0 (0) | 1 / 0 | none ×24 |
| swampy | arthropods | hard | 0 % | 0 | 0 / 3 | — | — | — | — | 25.7 (25.7) | 0 (0) | 0 / 0 | none ×24 |
| swampy | sea | easy | 0 % | 0 | 0 / 2 | — | — | — | — | 30.2 (30.2) | 0 (0) | 1 / 0 | none ×24 |
| swampy | sea | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 28 (28) | 0 (0) | 1 / 0 | none ×24 |
| swampy | sea | hard | 0 % | 0 | 0 / 3 | — | — | — | — | 27.9 (27.9) | 0 (0) | 0.8 / 0 | none ×24 |
| swampy | micro | easy | 0 % | 0 | 0 / 2 | — | — | — | — | 29.2 (30.3) | 1 (0) | 2.5 / 0 | none ×24 |
| swampy | micro | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 26.3 (26.6) | 0.8 (0) | 1.8 / 0 | none ×24 |
| swampy | micro | hard | 0 % | 0 | 0 / 3 | — | — | — | — | 26.1 (26.2) | 0 (0) | 1 / 0 | none ×24 |
| swampy | flora | easy | 0 % | 0 | 0 / 2 | — | — | — | — | 31.1 (31.1) | 0 (0) | 1 / 0 | none ×24 |
| swampy | flora | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 28.7 (28.7) | 0 (0) | 1 / 0 | none ×24 |
| swampy | flora | hard | 0 % | 0 | 0 / 3 | — | — | — | — | 28.5 (28.5) | 0 (0) | 0 / 0 | none ×24 |

- Out of its range: good arthropods hard: win 83 % (the goal: 15 %–60 %)
- Out of its range: good micro medium: win 100 % (the goal: 65 %–90 %)
- Out of its range: good micro hard: win 96 % (the goal: 15 %–60 %)
- Out of its range: good flora medium: win 92 % (the goal: 65 %–90 %)
- Out of its range: good flora hard: win 67 % (the goal: 15 %–60 %)
- Out of its range: decent flora medium: win 88 % (the goal: 20 %–50 %)

<!-- bot ch3 end -->

### Session 12g: the bot of chapter 3, and its first balance

Where 12a–12e left chapter 3: the bot played it only through the chapter-2 blocks, and badly. It looked for the capital's "air" creatures with chapter 2's 🐾 (wrong for the dried swamp, 🐾 ☀, and wrong for Flora), had no Flora, used ids of chapter 2's map, lost the Upwelling to a hunter about day 11 and then starved of nitrogen, and never built a Peat Bog nor a Town Hall. Its quick table (6 seeds; good Medium / good Hard / decent Medium): Arthropods 50 / 0 / 0, Sea Dwellers 17 / 0 / 0, Microworld 33 / 0 / 0; good Sea Dwellers lost Easy.

**The bot** (`tools/bot.js --ch 3`, blocks marked "chapter 3"; chapters 1 and 2 play as before), what spec/chapter3.md › 13 asks:

- **Flora** is the fourth kingdom of the table. Rooted (immobile) stacks are hired into the capital's garrison, never into an army; its Nests' Sugar comes by itself.
- **Pulse 1.** The capital's creatures "of the air" are those of 🐾 ☀ (the capital's conditions after pulse 1): the Nest of the first level that has one is the first building of the plan, and its variant is opened before any other (the egg or the seed first). `SETTLE_MIN` of them stay in the capital's garrison; the swamp's sites are settled only with them. A guard that dies at pulse 1 by itself (a swamp creature on a swamp tile: the fords, the swamp sites, the roach dwelling) is fought only when cheap; otherwise the Leader goes elsewhere and the guard is gone after day 29.
- **The near goals** of chapter 3: the Peat (C, free, next to the capital), the Upwelling (N, P) and the coal blueprint (the Peat Bog); side goals the Swamp Mud, the Cold Upwelling and the Sea-lily Limestone for the water Leader, the Glossopteris Litter and the Weathered Rock for the land Leader. A goal that became the other realm at pulse 1, or has no way, is dropped (the water Leader waited for days at a dried guard before). Good fights a side goal only when cheap (it lost its army on sure-but-costly side fights).
- **The Peat Bog** (13.3): built in the capital when a Nest 4–5 waits for O₂ (built, next in the plan, or opened by the Colony Centre, and its creature needs more O₂ than the air has) and C is spare (the next building's C + 90); while it waits the Exchange keeps its price (60 C) instead of trading it, and a working bog keeps a day of peat. Paused when C is short (the next building + a day of peat + 30), when no Nest waits, and from O₂ 28.5 % (never above the fire risk on purpose). Built in 9 of 48 Medium games of the Arthropods (day 16), 14 of the Sea Dwellers' (day 20); never for the Microworld and Flora, whose creatures need no O₂ above 21 %.
- **Fire weeks** (13.4): a Leader in a marked patch steps out (unless it stands in a colony, a firebreak); no site in the patch is settled that week. No bot game on Medium or Hard reached a fire week (the top O₂ of a game: 24.5–27 % on Medium, 28.5 % at most).
- **The town** (13.7, good): after pulse 1 took the capital's wet creatures, the first land settlement that lives on gets the Town Hall; the town builds the Nest of the land Leader's next settlers (levels 1–3) and hires them there; the land Leader refills there when that is nearer to its site. Built in 1–11 of 24 good games a row (most by the Microworld and Flora, on day 36–47): in most games the capital had no wet creatures left to lose at pulse 1.
- **Profile `swampy`** (13.8): never leaves the swamp, never evolves; it settles the swamp's sites with its wet creatures. It loses every game on every difficulty (the run fails if it wins). What the game told it before pulse 1: the site card's line "In the great dying the Coal Swamp becomes 🐾 Land, ☀ Dry …" and the threat card's "At pulse 1 your capital in the Coal Swamp stands, but only its creatures that live in 🐾 ☀ stay: now 0" (mistakes-check › wetSwamp, noDryHome).

**The data changed (old → new):**

| What | Where | Old | New | Why |
|---|---|---|---|---|
| The Incubator | `CHAPTERS[3].prices` | 120 C (the building's own price) | 60 C, as chapter 2 | the second Leader hatched on day 14–17 and decent won no Medium game but Flora's; with 60 C decent wins 27–38 % |
| Flora's guards of the Upland, the South and the Cold Sea | `nFor.flora` in `data/maps/ch3.js`: gUp1, gUp2, gSouth1, gSouth2, gCold1, gCold2 | varanops 12; 4 + 6; lystrosaurs 8; arthropleura 3; stethacanthus 6; 12 + 4 | 18; 5 + 9; 12; 4; 9; 13 + 4 | Flora (its Nests' Sugar, its second Leader on day 8) won 83–100 % of Medium and 67–100 % of Hard, good and decent alike |
| The Deep guards for the Arthropods | `nFor.arthropods`: gDeep1, gDeep2 | stethacanthus 6; helicoprion 4 | 4; 3 | horseshoe crabs are the Arthropods' only water army: their water Leader settled nothing; decent won no Medium game |
| The South, Cold Sea and Deep guards for the Sea Dwellers | `nFor.sea`: gSouth1, gCold1, gCold2, gDeep1, gDeep2 (its `alt`) | lystrosaurs 8; 6; 12 + 4; 6; 6 | 6; 4; 8 + 3; 4; 4 | the Sea Dwellers settle late (their land creature is of level 3): good won 50 % of Medium |

Not changed, and why: **the days** (29 / 50, Easy 36 / 64): Easy is won 100 % by good and decent on every kingdom, and Hard is harder than Medium for each. **The O₂ rates**: with plants only O₂ reaches 23 % on day 17–21 and 25 % on day 24–32 (with a bog all game: 14–18 and 21–29) — the 12c goal "25 % by week 4" holds with a bog for every kingdom and without one for Flora; the bot's games end with 24.5–27 % on Medium, under the fire risk. **Hunters on Expert**: the spec's 3 (chapter3.md › 11) changes nothing: the list of `CHAPTERS[3].hunters` has at most 2 for a kingdom (a kingdom never hunts itself; the Meganeura does not hunt the Microworld; Flora has only the Edaphosaurus), so `hunterCount` was not added. **Unit prices** (`unitCosts`): no "hire everything" army was seen.

**Flora's O₂ and the fire risk** (`economy-check --ch3`). With a Peat Bog kept all game Flora's air reaches 30 % on day 48. A fire is announced at a week's start with O₂ ≥ 30 % and burns at the next one: the last week start whose fire can burn before the end (day 50) is day 43, when Flora's air has 29.2 %. So no fire comes; economy-check now fails only on a week start with the risk early enough for its fire to burn, and prints Flora's day 48 as a line (no NOTE).

**Tried** (good Medium / good Hard / decent Medium; 12 seeds unless said):

| setup | Arthropods | Sea | Microworld | Flora |
|---|---|---|---|---|
| the 12g bot, 12a's data (6 seeds) | 83 / 17 / 0 | 50 / 0 / 0 | 67 / 50 / 0 | 83 / 67 / 83 |
| + the Incubator 60 C and 3 hunters on Hard (6 seeds; the hunters change nothing) | 67 / 0 / 0 | 50 / 17 / 50 | 100 / 33 / 50 | 100 / 83 / 67 |
| + Flora's guards × 1.3, the Arthropods' Deep 4 / 3, the Sea Dwellers' South 6 and Cold 5 | 100 / 17 / 50 | 50 / 17 / 33 | 92 / 33 / 33 | 92 / 58 / 83 |
| + Flora's guards × 1.6, the Sea Dwellers' Cold and Deep lower | 100 / 17 / 50 | 50 / 8 / 42 | 92 / 33 / 33 | 58 / 17 / 67 |
| chosen: Flora's guards about × 1.5, the bog's price kept from the Exchange (48 seeds) | 56 / 48 / 27 | 79 / 27 / 38 | 85 / 33 / 35 | 73 / 46 / 79 |

(The bog rule touches only the Arthropods and the Sea Dwellers: the Microworld's and Flora's creatures need no O₂, so for them no Nest ever waits. Before it the Exchange traded every spare C, so the bog was never built.)

**Where it landed** (48 seeds): good Medium 56 / 79 / 85 / 73 %, good Hard 48 / 27 / 33 / 46 %, decent Medium 27 / 38 / 35 / 79 % (Arthropods / Sea Dwellers / Microworld / Flora). Inside the goals: good Medium for the Sea Dwellers, the Microworld and Flora; good Hard for all four; decent Medium for the Arthropods, the Sea Dwellers and the Microworld; Easy won by good and decent on every kingdom; lazy, passive and swampy 0 %; Hard harder than Medium for every kingdom's good bot. The table above (`--ch 3 --md`, 24 seeds): good Medium 54 / 88 / 83 / 63 %, Hard 46 / 29 / 42 / 46 %; decent Medium 38 / 29 / 46 / 75 %, Hard 8 / 42 / 0 / 96 %; Easy 100 % for good and decent but good Flora's 96 % (one game of 24); lazy, passive and swampy 0 %. With 24 seeds a row moves by 10–15 points against the 48 seeds.

**Still out, and why.**
- **The good Arthropods on Medium (56 %, the goal 70–90 %).** On 12 seeds before the bog rule they won 100 % of Medium and 17 % of Hard; with it 56 % and 48 %. The bog's price kept from the Exchange (60 C, 15 N) slows their Nests on Medium; on Hard the same bog brings their level 4 creatures (O₂ 23–25 %) sooner. A narrower rule (keep the price only once Nest 4 is next in the plan) is the next session's first try; their South guards for the Arthropods are the data lever.
- **decent Flora wins 79 % of Medium (48 seeds), more than good (73 %), and 96 % of Hard (24 seeds).** Flora's guards × 1.6 cut good to 58 / 17 % and left decent at 67 %: good waits for a sure battle with a margin (`sureCh2`) and decent does not, and Flora's army (rooted stacks, regrowth) loses little in the battles decent takes. As 11j's decent Microworld, it needs a lever that touches the plain plan and not the careful one (Flora's Nest growth in chapter 3), not the guards. Why decent Flora wins Hard more often than Medium was not read in this session's logs: it is the next balance session's first look, with decent Sea Dwellers (42 % on Hard, 29 % on Medium; 24 seeds).
- **Hard for decent is not always harder than Medium** (Flora and the Sea Dwellers, above); for good it is, on every kingdom.
- **good Flora lost one Easy game of 24** (96 %): the first such loss of the chapter; decent won all 24.
- **The rates move by 20–40 points between 6, 12 and 48 seeds**: each seed is its own map (`shuffle`), and the first sites of a game decide it. Only the 48-seed row is a measure.
- **The Town Hall and the fire weeks are rare in the bot's games** (the town only when wet creatures were in the capital at pulse 1; no fire week on Medium or Hard): they are checked by mistakes-check (fireColony, a fire forced on a settlement) and chapter-check, not by the table.

**The mistakes of chapter 3** (`mistakes-check.js --ch 3`, the part "Mistakes of chapter 3" below; 6 seeds a cell, so a cell moves by 17–33 points). Every mistake is won on Easy by every kingdom; the one hard case is **noDryHome** (no 🐾 ☀ creatures at home before pulse 1): the capital then does not count at the end, the Arthropods win 33 % of Easy and 0 % of Medium, the Sea Dwellers and the Microworld 17–33 % of Medium. The game says it twice before pulse 1, on the threat card: "At pulse 1 your capital in the Coal Swamp stands, but only its creatures that live in 🐾 ☀ stay: now 0. At the end it needs 8 of them." **wetSwamp** (a settlement of wet creatures in the swamp, lost at pulse 1) costs little: the site card warns ("In the great dying the Coal Swamp becomes 🐾 Land, ☀ Dry …") and the settlers are a few of the starting army. **bogAteC** (the bog on day 6–7, never paused) costs the Sea Dwellers a game in 6 on Medium; the bog's card has no warning line, only the C it buries a day ("Tonight: buries 6 C …") and its Pause button; a warning when the stock's C falls below the next building's price is a possible UI step. **fireColony** costs a week of the settlement's plant Sugar ("no Sugar till day …") and changed no Medium result; the week's pop-up named the patch and the ways out. **noAcidCold** (the Cold Sea without ⚗): the settlement dies at the end, but it was the bot's spare biome; the site card names ⚗.

### Session 12h: the chapter 3 table after the merge of 12f

Sessions 12f (the goal line, the quests) and 12g (the bot) were built side by side; the table above is the 12g bot on the merged game (24 seeds, `--ch 3 --md`, no data changed in 12h). Rows that moved against the 12g table: good Arthropods Medium 54 → 75 %, good Sea Dwellers Hard 29 → 42 %, good Flora Easy 96 → 100 %, decent Sea Dwellers Hard 42 → 21 %, decent Arthropods Hard 8 → 0 %, decent Flora Medium 75 → 88 % (the others within a game or two). **Why: 12f's quests of the week.** Before 12f chapter 3 offered chapter 2's quest kinds (`QUEST_ORDER_CH2`); 12f gave it its own (`QUEST_ORDER_CH3`: dryHome, peat, fly, forest first), which the bot does by itself while it plays (8 creatures of dry land at home, a Peat Bog) — so its Leaders get the rewards (experience, atoms) more often. Played with chapter 2's order (`--tweak "QUEST_ORDER_CH3.splice(0, 99, ...QUEST_ORDER_CH2)"`) the six rows come back to the 12g numbers exactly (54, 29, 8, 42, 75 %). The 12h fixes (the town's advice follows the goal line in chapter 3, the Exchange opens on what is short, the Nest's count) are UI only and do not touch the bot. Not tuned here: the good Arthropods on Medium are now inside 70–90 %; decent Flora on Medium (88 %, a NOTE) is further above its 20–50 % than before, and decent Sea Dwellers win Hard (21 %) less often than Medium (29 %) now, as they should.

### Session 12i: chapter 3's balance follow-up — two places where good played wrong

Where 12h left it (the 12h bot and data, 48 seeds; Arthropods / Sea Dwellers / Microworld / Flora): good Medium 63 / 77 / 85 / 69 %, good Hard 52 / 40 / 33 / 46 %, decent Medium 27 / 38 / 38 / 83 %, decent Hard 0 / 29 / 0 / 98 %. Out: good Arthropods on Medium (the 12h table's 75 % was seeds 1–24 only: seeds 25–48 lost 13 of 24), decent Flora (above 50 % and above good), decent Flora and Sea Dwellers winning Hard more often or as often as Medium.

**What the logs showed** (`--log`, and a dump of each colony's garrison and each Leader's army every few days):

- **Good Flora lost games by its town.** In 3 of its 8 lost Medium games of 24 (seeds 5, 14, 15) the South settlement, founded on day 23–41, died in the Great Dying. The town (13.7, good only) was the South settlement; the land Leader's pickup took "the settlers above `SETTLE_MIN`" counting all of the town's creatures, so it took the ☀ Calamites (the ones that live in the South after the end) and left 30 ❄ mosses (that do not). The South then had 4 of the 8 creatures it needed. **Fixed in the bot**: the pickup keeps `SETTLE_MIN` creatures that live there after the end (`colonyFate`).
- **Good's water Leader waited at home to the end.** In all 18 of the good Arthropods' lost Medium games of 48 the Deep was never settled. In the game read day by day (seed 44) the water Leader's site was the Helicoprion's (0 of 3 forecasts won, the losses all its settlers), so "enough settlers after the battle" was never true, and the bot went home "for more settlers" every day instead of trying the other Deep site (Stethacanthus, 3 of 3 won) — 12g's "skip a site for a week" ran only once the settlers were enough. **Fixed in the bot** (chapter 3, good): when the settlers are in the army but the guard is not sure, the site counts as a guard it cannot beat yet: after 4 days it is passed over for a week and another site is picked.
- **12g's bog idea** (keep the bog's price only once a Nest 4–5 is built or next in the plan): "opened by the Colony Centre" meant the Centre 2 (day 5), so the bog's 60 C were kept from the Exchange almost all game. With the narrower rule the bog was never built, and good Hard fell (below). The kept 60 C is what keeps carbon for the next building on Hard; the rule stays as 12g wrote it.

**Setups tried** (good Medium / good Hard / decent Medium):

| setup | seeds | Arthropods | Sea | Microworld | Flora |
|---|---|---|---|---|---|
| 12h (start) | 48 | 63 / 52 / 27 | 77 / 40 / 38 | 85 / 33 / 38 | 69 / 46 / 83 |
| + the town keeps its survivors | 48 | 63 / 52 / — | 77 / 40 / — | 85 / 33 / — | 79 / 46 / — |
| + 12g's narrower bog rule (left off) | 48 | 67 / 23 / 27 | 73 / 21 / 23 | | |
| the Arthropods' Deep guard 3 (was 4), before the skip fix | 24 | 75 / 50 / 50 | | | |
| the Arthropods' Deep guard 2, before the skip fix | 24 | 75 / 67 / 63 | | | |
| the Arthropods' Upland guards about × 0.75, before the skip fix | 24 | 67 / 58 / 33 | | | |
| **chosen: + the skip of a guard it cannot beat** | 48 | **79 / 77 / 27** | **83 / 42 / 38** | **100 / 94 / 38** | **88 / 54 / 83** |
| + Hard ends on day 46 (was 50) | 24 | – / 63 / – | – / 0 / – | – / 88 / – | – / 46 / – |
| + the Arthropods' Deep 6 and Helicoprion 4, the Microworld's Deep 8, Helicoprion 5, South 10 and 4 | 24 | 75 / 46 / 4 | | 100 / 88 / 42 | |

(The guard sizes did not move good Medium of the Arthropods on seeds 1–24: its losses were the waiting water Leader, not the guard. The Hard end on day 46 took every Hard game from the Sea Dwellers, whose land settlers are of level 3, and decent Flora's Hard only to 79 %. A bigger Deep guard took the Arthropods' decent to 4 %: their only water creatures are horseshoe crabs of level 1.)

**No data changed** (`data/maps/ch3.js`, `CHAPTERS[3]` as 12g left them). The two bot fixes are chapter 3's and good's only; chapters 1 and 2 play as before.

**Where it landed** (48 seeds): good Medium 79 / 83 / 100 / 88 %, good Hard 77 / 42 / 94 / 54 %, decent Medium 27 / 38 / 38 / 83 %, decent Hard 0 / 29 / 0 / 98 % (Arthropods / Sea Dwellers / Microworld / Flora). In range: good Medium of the Arthropods, the Sea Dwellers and Flora; good Hard of the Sea Dwellers; decent Medium of the Arthropods, the Sea Dwellers and the Microworld; good ≥ decent on Medium for every kingdom (Flora 88 / 83 %; on Hard decent Flora still wins more: 98 / 54 %); Easy won by good and decent; lazy, passive and swampy 0 %. The table above is the same setup on 24 seeds (`--ch 3 --md`): good Medium 75 / 79 / 100 / 92 %, Hard 83 / 50 / 96 / 67 %, decent Medium 38 / 29 / 46 / 88 %, Hard 0 / 21 / 0 / 96 % — on these 24 seeds the good Arthropods win Hard more often than Medium (83 / 75 %; on 48 seeds 77 / 79 %).

**Still out, and why.**

- **Good Hard is too easy for the Arthropods (77 %), the Microworld (94 %) and Flora (54 %), and the Microworld's good Medium is 100 %.** These rows were low only because good waited at home; once it plays its sites in turn, a careful player wins Hard nearly as often as Medium. The guards are the lever, but every guard size tried moved a decent row out first (the Arthropods' decent rests on its weak water army). The next try: Hard-only guards (a `nFor` by difficulty, or the far guards of the land Leader's Upland and South, which decent rarely reaches before day 40).
- **Decent Flora wins 83 % of Medium and 98 % of Hard** (good 88 % and 54 %). Its wins are founded on days 40–46: in the last 10 days decent fights any sure guard, with an army of Peat moss with Acid Resistance (water, land, cold and acid: one cheap creature for the Cold Sea and, with the Calamites, the South) hired from the Nests' own Sugar. It wins Hard more often than Medium because on Hard its side goals are not sure, so it skips them and goes to the South on day 28–31 (on Medium it spends days 24–29 on the Weathered Rock): the bot's plan, not the difficulty. Not tried in this session: Peat moss dearer in chapter 3 (`unitCosts`), or Flora's Nest Sugar (`KINGDOMS.flora.trait.nestSugar` 2 → 1; it is Flora's trait in every chapter).
- **Decent Hard for the Arthropods and the Microworld is 0 %**: harder than Medium, as it should be, but no thinking child of those kingdoms wins Expert.

**Can a child play worse than the good bot and still win?** On Easy yes: good and decent win every game of every kingdom (the table), and every mistake of "Mistakes of chapter 3" is still won on Easy but noDryHome (the Arthropods 33 %, the Sea Dwellers 83 % of Easy; `mistakes-check --ch 3` with the 12i bot, not written with `--md`). On Medium decent — the plain plan of a thinking child — wins 27–38 % for three kingdoms (Flora more), which is the goal. The 12h playtest's "1 of 3 biomes at pulse 1" is what the bot does too: its first land colony comes on day 26–44 (good) and 37–47 (decent) on Medium, after pulse 1 (day 30); the biomes come in the second half. The slow early Sugar and nitrogen of the playtest are the chapter's design ("rich in carbon, short of nitrogen": the Exchange turns one into the other); they were not changed.

<!-- bot ch4 -->

## The bot: chapter 4 to its end

Written by `node kingdoms-of-life/tools/bot.js --ch 4 --md` (24 seeds a row; each seed plays its own reshuffled map of chapter 4). Five kingdoms (the Reptiles too). The profiles are chapter 3's, with the rules of chapter 4 (spec/chapter4.md › 13): the capital in the rift dies at the end and does not count, so no Nest is built for its garrison; the Reptiles' first Leader takes the land sites (their start army is of the land); the near goals are the Reeds and the Lake Mud (free, in the rift), the land Leader's the wax blueprint and the Weathered Rock; a site whose biome pulse 1 turns (the salt flat) is settled before it only with creatures that live there now, after the Long Rain and at the end; an army with a stack without ☀ drinks at a waterhole on a short detour when its way crosses dry land; trehalose goes on the land Leaders, salt on every Leader; spare phosphorus is traded at the Exchange; a land colony gets Roots before a dry week, and once wax is known the Meadow of a dry colony grows to the Cycad Garden. good raises its first land settlement that lives on to a town at once (it keeps the Town Hall's price until then) and settles with 12 creatures that live there, the lowest levels first. lazy never evolves; passive never settles; thirsty plays as decent but never drinks, never builds Roots nor the Cycad Garden and equips no trehalose; stayHome (chapter 3's swampy) never leaves the rift and never evolves (it must lose). The days are the average of the games that reached them (in brackets how many did, when not all).

| profile | kingdom | difficulty | win | stars | biomes / K | second Leader, day | first land colony, day | town, day | drinks | Roots built | Cycad Garden, day | top O₂ | settled (lost to hunters) | battles won / lost | the catastrophe left life in |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| good | arthropods | easy | 100 % | 2 | 3.5 / 2 | 10 | 25.8 | 46.7 (6) | 7.8 | 0 | — | 27.3 | 3.5 (0) | 11.1 / 0 | desert+polar4+lakeBasin ×9, desert+upland4+lakeBasin+polar4 ×7 |
| good | arthropods | medium | 71 % | 0.8 | 2.8 / 3 | 14 | 32.5 | 42 (5) | 3.3 | 0 | — | 24.2 | 2.8 (0) | 7.6 / 0 | lakeBasin+desert+polar4 ×5, desert+lakeBasin+polar4 ×5 |
| good | arthropods | hard | 46 % | 0.5 | 2.5 / 3 | 15 | 38.5 | 45 (1) | 1 | 0 | — | 24 | 2.5 (0) | 6.3 / 0 | lakeBasin+desert ×13, lakeBasin+desert+polar4 ×9 |
| good | sea | easy | 100 % | 1.9 | 3 / 2 | 9 | 30.1 | — | 5.3 | 0 | — | 27.3 | 3 (0) | 10.3 / 0 | panthalassa+polar4+boreal ×5, panthalassa+polar4+lakeBasin ×5 |
| good | sea | medium | 67 % | 0.7 | 2.6 / 3 | 15 | 34.3 (23) | 37.8 (5) | 5 | 0 | — | 24.3 | 2.7 (0) | 7.9 / 0 | polar4+lakeBasin+panthalassa ×7, polar4+lakeBasin+boreal ×4 |
| good | sea | hard | 50 % | 0.6 | 2.6 / 3 | 16 | 39.5 (19) | 43 (1) | 4.2 | 0 | — | 24.1 | 2.7 (0) | 8.1 / 0 | polar4+lakeBasin ×5, lakeBasin+panthalassa ×2 |
| good | micro | easy | 100 % | 2 | 3 / 2 | 7 | 21.7 | 29.1 (9) | 4 | 0 | — | 27.9 | 3 (0) | 10 / 0 | desert+boreal+polar4 ×11, desert+boreal+upland4 ×4 |
| good | micro | medium | 83 % | 1 | 3 / 3 | 11 | 27.8 | — | 2.6 | 0 | — | 25.5 | 3.1 (0) | 8.7 / 0.1 | boreal+desert+polar4 ×9, boreal+desert+upland4+polar4 ×4 |
| good | micro | hard | 71 % | 0.8 | 2.8 / 3 | 12.8 | 32.4 | 42 (1) | 1.5 | 0 | — | 25.1 | 2.8 (0) | 8.1 / 0 | boreal+desert+polar4 ×7, boreal+desert ×7 |
| good | flora | easy | 100 % | 2 | 3.2 / 2 | 6 | 18.8 | 30.9 (8) | 3.7 | 0.3 | — | 28.2 | 3.2 (0) | 9.8 / 0 | desert+boreal+lakeBasin ×7, desert+boreal+upland4 ×4 |
| good | flora | medium | 88 % | 1.2 | 3.2 / 3 | 11 | 23.6 | 38.3 (19) | 5.9 | 0.1 | — | 24.4 | 3.2 (0) | 10.1 / 0 | lakeBasin+desert+boreal ×7, lakeBasin+desert ×3 |
| good | flora | hard | 33 % | 0.4 | 2.4 / 3 | 11 | 28 | 39.8 (6) | 3.3 | 0 | — | 24.2 | 2.4 (0) | 8.3 / 0 | lakeBasin+desert ×16, lakeBasin+desert+polar4 ×3 |
| good | reptiles | easy | 100 % | 2 | 3 / 2 | 8 | 11.5 | 17.3 (18) | 3.3 | 0 | — | 29.9 | 3 (0) | 8.5 / 0 | desert+polar4+upland4 ×12, desert+upland4+polar4 ×9 |
| good | reptiles | medium | 75 % | 0.8 | 2.8 / 3 | 16.1 | 9.1 | 21.9 (16) | 2.6 | 0 | — | 26 | 3.1 (0.4) | 7.3 / 0 | desert+upland4+polar4 ×11, desert+upland4 ×6 |
| good | reptiles | hard | 54 % | 0.5 | 2.5 / 3 | 19.6 (20) | 10.6 | 23.1 (19) | 2.7 | 0.2 | — | 25.8 | 3 (0.5) | 6.5 / 0 | desert+upland4 ×8, desert+polar4+upland4 ×6 |
| decent | arthropods | easy | 100 % | 1.9 | 3 / 2 | 12 | 32.2 | — | 10.5 | 0.2 | — | 27.7 | 3 (0) | 14.5 / 0 | desert+polar4+lakeBasin ×4, desert+lakeBasin+polar4 ×3 |
| decent | arthropods | medium | 67 % | 0.8 | 2.7 / 3 | 17 | 33.8 | — | 6.1 | 0 | — | 24.5 | 2.9 (0) | 8.1 / 0 | desert+lakeBasin ×6, desert+lakeBasin+polar4 ×6 |
| decent | arthropods | hard | 17 % | 0.2 | 1.9 / 3 | 16 | 35.5 | — | 0.6 | 0 | — | 24.2 | 2 (0.1) | 4.1 / 0 | desert+polar4 ×12, desert ×6 |
| decent | sea | easy | 100 % | 1.9 | 2.9 / 2 | 8 | 28.8 | — | 5.3 | 0 | — | 27.7 | 2.9 (0) | 10.3 / 0 | polar4+panthalassa+lakeBasin ×11, polar4+lakeBasin+panthalassa ×8 |
| decent | sea | medium | 38 % | 0.4 | 2.2 / 3 | 13.6 | 32 (23) | — | 5.5 | 0 | — | 24.6 | 2.5 (0.1) | 9.6 / 0.2 | polar4+lakeBasin ×6, polar4+boreal+lakeBasin ×3 |
| decent | sea | hard | 50 % | 0.7 | 2.4 / 3 | 14.1 | 36.8 (23) | — | 4.1 | 0 | — | 24.2 | 2.8 (0.3) | 8.8 / 0 | boreal+lakeBasin+polar4+panthalassa ×3, lakeBasin ×2 |
| decent | micro | easy | 100 % | 2 | 3 / 2 | 8 | 43 | — | 4.3 | 0.3 | — | 27.9 | 3 (0) | 13.5 / 0.1 | boreal+desert+polar4 ×14, boreal+polar4+desert ×5 |
| decent | micro | medium | 42 % | 0.4 | 2.3 / 3 | 13.2 | 40.1 (22) | — | 1.9 | 0 | — | 24.6 | 2.3 (0.1) | 9.5 / 0 | boreal+desert ×10, boreal+desert+polar4 ×5 |
| decent | micro | hard | 63 % | 0.7 | 2.6 / 3 | 13.1 | 40.4 (23) | — | 1.5 | 0 | — | 24.5 | 2.7 (0) | 8.7 / 0 | boreal+desert ×7, boreal+desert+polar4 ×6 |
| decent | flora | easy | 100 % | 1.5 | 2.6 / 2 | 7 | 23.7 | — | 6 | 0.2 | — | 27.9 | 2.6 (0) | 10 / 0.1 | desert+lakeBasin ×11, desert+lakeBasin+upland4 ×4 |
| decent | flora | medium | 0 % | 0 | 2 / 3 | 15 | 27 | — | 0.9 | 0 | — | 24.5 | 2 (0) | 4.5 / 0.1 | desert+lakeBasin ×24 |
| decent | flora | hard | 8 % | 0.1 | 1.7 / 3 | 16 | 36.1 (15) | — | 3.8 | 0 | — | 23.8 | 1.7 (0) | 5.4 / 0.1 | lakeBasin+desert ×13, lakeBasin ×9 |
| decent | reptiles | easy | 100 % | 1.9 | 2.9 / 2 | 10 | 7 | — | 0 | 0.5 | — | 30.7 | 2.9 (0) | 6.9 / 0.1 | desert+polar4+upland4 ×14, desert+upland4+polar4 ×8 |
| decent | reptiles | medium | 29 % | 0.3 | 2.2 / 3 | 16.6 | 8.9 | — | 0 | 0 | — | 25.8 | 2.4 (0.2) | 5.2 / 0 | desert+upland4 ×13, desert+upland4+polar4 ×4 |
| decent | reptiles | hard | 33 % | 0.3 | 2.3 / 3 | 17.6 | 24.4 | — | 0 | 0.2 | — | 25 | 2.5 (0.2) | 5.8 / 0.1 | upland4+desert ×7, upland4+polar4+desert ×4 |
| lazy | arthropods | easy | 0 % | 0 | 0 / 2 | 11 | — | — | 0 | 0 | — | 26.9 | 0 (0) | 0 / 0 | none ×24 |
| lazy | arthropods | medium | 0 % | 0 | 0 / 3 | 14 | — | — | 0 | 0 | — | 24.8 | 0 (0) | 0 / 0 | none ×24 |
| lazy | arthropods | hard | 0 % | 0 | 0 / 3 | 14 | — | — | 0 | 0 | — | 24.8 | 0 (0) | 0 / 0 | none ×24 |
| lazy | sea | easy | 0 % | 0 | 0 / 2 | 8 | — | — | 0 | 0 | — | 27 | 0 (0) | 0 / 0 | none ×24 |
| lazy | sea | medium | 0 % | 0 | 0 / 3 | 16 | — | — | 0 | 0 | — | 24.6 | 0 (0) | 0 / 0 | none ×24 |
| lazy | sea | hard | 0 % | 0 | 0 / 3 | 16 | — | — | 0 | 0 | — | 24.6 | 0 (0) | 0 / 0 | none ×24 |
| lazy | micro | easy | 0 % | 0 | 0 / 2 | 8 | — | — | 0 | 0 | — | 26.7 | 0 (0) | 0 / 0 | none ×24 |
| lazy | micro | medium | 0 % | 0 | 0 / 3 | 16 | — | — | 0 | 0 | — | 24.5 | 0 (0) | 0 / 0 | none ×24 |
| lazy | micro | hard | 0 % | 0 | 0 / 3 | 16 | — | — | 0 | 0 | — | 24.5 | 0 (0) | 0 / 0 | none ×24 |
| lazy | flora | easy | 100 % | 1 | 2 / 2 | 6 | 18 | — | 0 | 0 | — | 28.3 | 2 (0) | 2 / 0 | desert+boreal ×24 |
| lazy | flora | medium | 0 % | 0 | 1.9 / 3 | 13 | 31.6 | — | 0 | 0 | — | 25.2 | 1.9 (0) | 2.5 / 0.1 | desert+boreal ×22, desert ×2 |
| lazy | flora | hard | 0 % | 0 | 1.9 / 3 | 16 | 39.3 | — | 0 | 0 | — | 23.9 | 1.9 (0) | 2.5 / 0.1 | desert+boreal ×21, desert ×3 |
| lazy | reptiles | easy | 100 % | 1 | 2 / 2 | 10 | 7 | — | 0 | 0 | — | 29 | 2 (0) | 3.8 / 0.1 | desert+upland4 ×24 |
| lazy | reptiles | medium | 0 % | 0 | 2 / 3 | 28.8 (4) | 7 | — | 0 | 0.2 | — | 24.8 | 2 (0) | 4 / 0 | desert+upland4 ×23, desert ×1 |
| lazy | reptiles | hard | 0 % | 0 | 2 / 3 | 25.1 (17) | 8.5 | — | 0 | 0.2 | — | 25.1 | 2 (0) | 3.8 / 0.1 | desert+upland4 ×24 |
| passive | arthropods | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 | — | 27.1 | 0 (0) | 0 / 0 | none ×24 |
| passive | arthropods | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.8 | 0 (0) | 0 / 0 | none ×24 |
| passive | arthropods | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.8 | 0 (0) | 0 / 0 | none ×24 |
| passive | sea | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 | — | 27.1 | 0 (0) | 0 / 0 | none ×24 |
| passive | sea | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.8 | 0 (0) | 0 / 0 | none ×24 |
| passive | sea | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.8 | 0 (0) | 0 / 0 | none ×24 |
| passive | micro | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 | — | 26.9 | 0 (0) | 0 / 0 | none ×24 |
| passive | micro | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.7 | 0 (0) | 0 / 0 | none ×24 |
| passive | micro | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.7 | 0 (0) | 0 / 0 | none ×24 |
| passive | flora | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 | — | 27.1 | 0 (0) | 0 / 0 | none ×24 |
| passive | flora | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.8 | 0 (0) | 0 / 0 | none ×24 |
| passive | flora | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.9 | 0 (0) | 0 / 0 | none ×24 |
| passive | reptiles | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 | — | 27.1 | 0 (0) | 1 / 0 | none ×24 |
| passive | reptiles | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.7 | 0 (0) | 1 / 0 | none ×24 |
| passive | reptiles | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.9 | 0 (0) | 1 / 0 | none ×24 |
| thirsty | arthropods | easy | 100 % | 1.8 | 3 / 2 | 12 | 32 (23) | — | 0 | 0 | — | 27.3 | 3 (0) | 14 / 0.1 | desert+lakeBasin+polar4 ×5, desert+polar4+lakeBasin ×5 |
| thirsty | arthropods | medium | 75 % | 0.8 | 2.7 / 3 | 17 | 34.2 | — | 0 | 0 | — | 24.5 | 2.8 (0) | 8 / 0 | desert+lakeBasin+polar4 ×11, desert+lakeBasin ×3 |
| thirsty | arthropods | hard | 17 % | 0.2 | 1.9 / 3 | 16 | 36.1 | — | 0 | 0 | — | 24.2 | 2.1 (0.2) | 3.9 / 0 | desert+polar4 ×10, desert ×6 |
| thirsty | sea | easy | 100 % | 2 | 3 / 2 | 8 | 28.9 | — | 0 | 0 | — | 27.7 | 3 (0) | 10.2 / 0 | polar4+panthalassa+lakeBasin ×11, polar4+lakeBasin+panthalassa ×8 |
| thirsty | sea | medium | 42 % | 0.4 | 2.2 / 3 | 13.6 | 32.4 | — | 0 | 0 | — | 24.6 | 2.4 (0) | 9.3 / 0.2 | polar4+lakeBasin ×7, polar4+boreal+lakeBasin ×4 |
| thirsty | sea | hard | 46 % | 0.6 | 2.5 / 3 | 14.1 | 36.9 (22) | — | 0 | 0 | — | 24.2 | 2.8 (0.3) | 8.8 / 0.1 | lakeBasin+boreal ×4, boreal+lakeBasin+polar4+panthalassa ×3 |
| thirsty | micro | easy | 100 % | 2 | 3 / 2 | 8 | 43.4 | — | 0 | 0 | — | 27.8 | 3 (0) | 13.1 / 0.1 | boreal+desert+polar4 ×13, boreal+desert+upland4 ×6 |
| thirsty | micro | medium | 42 % | 0.4 | 2.3 / 3 | 13.2 | 40.6 (22) | — | 0 | 0 | — | 24.5 | 2.3 (0.1) | 9.3 / 0 | boreal+desert ×10, boreal+desert+polar4 ×4 |
| thirsty | micro | hard | 54 % | 0.6 | 2.5 / 3 | 13.1 | 41.1 (22) | — | 0 | 0 | — | 24.4 | 2.5 (0) | 8.6 / 0 | boreal+desert ×8, boreal+desert+polar4 ×5 |
| thirsty | flora | easy | 100 % | 1.7 | 2.8 / 2 | 7 | 20.9 | — | 0 | 0 | — | 28.1 | 2.8 (0) | 9.3 / 0.2 | desert+lakeBasin ×8, desert+lakeBasin+polar4 ×5 |
| thirsty | flora | medium | 0 % | 0 | 2 / 3 | 15 | 27 | — | 0 | 0 | — | 24.5 | 2 (0) | 4.4 / 0 | desert+lakeBasin ×24 |
| thirsty | flora | hard | 4 % | 0 | 1.8 / 3 | 16 | 37.2 (19) | — | 0 | 0 | — | 23.8 | 1.8 (0) | 5.3 / 0.1 | lakeBasin+desert ×17, lakeBasin ×5 |
| thirsty | reptiles | easy | 100 % | 1.8 | 2.8 / 2 | 9.8 | 7 | — | 0 | 0 | — | 30.5 | 2.8 (0) | 6.9 / 0.1 | desert+polar4+upland4 ×11, desert+upland4+polar4 ×8 |
| thirsty | reptiles | medium | 29 % | 0.3 | 2.2 / 3 | 16.3 | 8.9 | — | 0 | 0 | — | 25.8 | 2.4 (0.2) | 5.2 / 0 | desert+upland4 ×13, desert+upland4+polar4 ×4 |
| thirsty | reptiles | hard | 33 % | 0.3 | 2.3 / 3 | 17.2 | 24.4 | — | 0 | 0 | — | 24.9 | 2.5 (0.2) | 5.8 / 0.1 | upland4+desert ×7, upland4+polar4+desert ×4 |
| stayHome | arthropods | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 | — | 31.4 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | arthropods | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 26.5 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | arthropods | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.7 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | sea | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 | — | 32.7 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | sea | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 26.8 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | sea | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 26.5 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | micro | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 | — | 32.4 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | micro | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 26.7 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | micro | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 26.1 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | flora | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 | — | 32.5 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | flora | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 26.7 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | flora | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 24.7 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | reptiles | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 | — | 32.7 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | reptiles | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 26.5 | 1 (0) | 1 / 0 | none ×24 |
| stayHome | reptiles | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 | — | 26.2 | 1 (0) | 1 / 0 | none ×24 |

- Out of its range: good sea medium: win 67 % (the goal: 70 %–90 %)
- Out of its range: good micro hard: win 71 % (the goal: 30 %–60 %)
- Out of its range: decent arthropods medium: win 67 % (the goal: 20 %–50 %)
- Out of its range: decent flora medium: win 0 % (the goal: 20 %–50 %)
- Out of its range: lazy flora easy: win 100 % (Easy: K 2, its base forms live in two biomes that stay)
- Out of its range: lazy reptiles easy: win 100 % (Easy: K 2, its base forms live in two biomes that stay)
- Out of its range: thirsty arthropods medium: win 75 % (the goal: 0 %–20 %)
- Out of its range: thirsty sea medium: win 42 % (the goal: 0 %–20 %)
- Out of its range: thirsty micro medium: win 42 % (the goal: 0 %–20 %)
- Out of its range: thirsty reptiles medium: win 29 % (the goal: 0 %–20 %)

<!-- bot ch4 end -->

### Session 13g: the bot of chapter 4, and its first balance

Where 13a–13e left chapter 4: the bot played it only through the chapter 3 blocks. It had no Reptiles, sent both Leaders to the capital's rift (which dies at the end), never drank, never built a town, and kept DNA for Nests it could not build. Its first table (6 seeds, the 13d data; good Medium / good Hard / decent Medium; Arthropods / Sea Dwellers / Microworld / Flora / Reptiles): 67 / 33 / 50, 0 / 0 / 67, 33 / 0 / 0, 100 / 100 / 67, 67 / 17 / 17.

**The bot** (`tools/bot.js --ch 4`, blocks marked "chapter 4"; chapters 1–3 play as before: their `--quick` tables are the same as before the change), what spec/chapter4.md › 13 asks:

- **The Reptiles** are the fifth kingdom of the table. Their start army is of the land only, so their first Leader is the land one. The auto battle uses no instincts (in any chapter), so Bask, Tail Drop and Boom are not used by the bot.
- **The doomed capital** (13.4): targets are only sites in biomes that stay. good raises the Town Hall in its first land settlement that stays (it keeps the Town Hall's price until it stands), then hires and refills there. stayHome settles only the rift and loses every game.
- **Pulse 1** (13.5): a site whose biome turns at pulse 1 (the salt flat) is settled before it only with creatures that live there at every stage; after the Long Rain the lake gets water creatures of ⚗. **Two-step biomes** (13.6): as 12g, the variant of the end's conditions first.
- **Water** (13.2, 13.3): an army with a stack that does not tolerate ☀ walks to a waterhole when its way crosses dry land and the detour is short (`DRINK_DETOUR` 4 move points); Roots in a land colony whose Water this week or next is below its Meadow's need; the Cycad Garden once wax is assembled in a dry colony; trehalose on the land Leaders, salt on every Leader. The wadi needs no bot rule: the path rule (`wadiTrap`) already waits.
- **The economy**: the plan adds the Incubator, Nests 3–5, the Meadow 2–3 and the Exchange; the Exchange trades phosphorus above 20 (it piled up to 190) for nitrogen or Sugar; DNA is kept only for the variants whose Nest stands (it was hoarded for Nests never built); good settles with 12 creatures (SETTLE_MIN + 4), the lowest levels first (the Reptiles gave their whole army to the first site).
- **Two Leaders** (12g's split): the water Leader no longer waits for the land Leader's settlers when the land Leader alone cannot reach the biomes still needed (`landCan`): the good Sea Dwellers won no Medium game before.
- **Profiles**: `thirsty` (decent that never drinks, never builds Roots nor the Cycad Garden and equips no trehalose nor salt) and `stayHome` (chapter 3's swampy: never evolves, never leaves the rift).

**The data changed (old → new):** only the guards' numbers per kingdom (`nFor` in `data/maps/ch4.js`; the other kingdoms keep 8.3's). battle-check now compares the guards with 8.3 and `nFor`.

| Guard | Creature (8.3, Medium) | New `nFor` | Why |
|---|---|---|---|
| gDes1, gDes2 (the Red Desert's sites) | Hyperodapedon 6; Desmatosuchus 5 | Flora 11; 9 · Microworld 4; 4 | Flora took the desert on day 15 and won 100 % of every difficulty; the Microworld reached the desert late (day 40+) |
| gUp1 (Conifer Upland) | Placerias 8 | Flora 17 · Reptiles 5 · Microworld 4 · Arthropods 6 | the Upland is the third biome of the Arthropods, the Reptiles and the Microworld: their land armies lost there or never tried |
| gUp2 | Herrerasaurus 3 (alt Coelophysis 10) | Flora 5 · alt Reptiles 6 | Flora won it at once; the Reptiles' kin army (10 Coelophysis) was the strongest land guard for them |
| gPol1, gPol2 (Polar Forest) | Lystrosaurus 10; Cynognathus 8 + Thrinaxodon 6 | Flora 15; 12 + 9 · Reptiles 6; 5 + 3 · Microworld 6; 5 + 4 · Arthropods 8; 6 + 5 | the same: the Polar Forest is the other third biome of the land kingdoms |
| gBor1, gBor2 (Boreal Sea) | Mixosaurus 6 + Saurichthys 6; Mixosaurus 14 | Sea 4 + 4; 10 · Flora 11 + 11; 21 | the Sea Dwellers' third water biome; Flora took the boreal coast at once |
| gCold, gDeep1, gDeep2 (alt) | Mixosaurus 10; Hybodus 6; Hybodus 8 | Sea 7; 4; 6 | the Sea Dwellers' way to the Cold Upwelling and Panthalassa |
| gFord2 | Placerias 6 | Reptiles 4 | the Reptiles' way east to the Upland |

**Not changed, and why.** **The days** (29 / 50, Easy 36 / 64): Easy is won 100 % by good and decent on every kingdom, and losses end with two biomes of three, not with too few days for the second one. **The prices and `unitCosts`**: no army bigger than chapter 3's was seen (the Sugar, not the price, set the hiring). **The calendar**: thirsty wins as often as decent (below), so a drier calendar would cut nothing that the guards do not. **The hunters**: 0–0.5 settlements a game were lost to hunters. **O₂**: the bot's games end with 24–27 % on Medium and Hard (economy-check: 27 % by week 7 with a Cycad Garden from day 29). Chapter 4 has no `fire` field (`CHAPTERS[4]`), so no fire week can come at any O₂; O₂ does not touch the balance, only the story (the era's air was poorer than today's: a higher `o2Rot` would bring it down if the owner wants the number right).

**Tried** (12 seeds unless said; good Medium / good Hard / decent Medium):

| setup | Arthropods | Sea | Microworld | Flora | Reptiles |
|---|---|---|---|---|---|
| the first chapter 4 bot, 13d's data (6 seeds) | 67 / 33 / 50 | 0 / 0 / 67 | 33 / 0 / 0 | 100 / 100 / 67 | 67 / 17 / 17 |
| + the town, the drink, the P trade, DNA only for Nests that stand | 0 / 0 / 58 | 42 / 58 / 67 | 75 / 33 / 0 | 100 / 100 / 83 | 75 / 8 / 17 |
| + `landCan`, the first `nFor` (Flora × 1.5, Sea lower) | 42 / 8 / 58 | 58 / 58 / 50 | 67 / 50 / 8 | 100 / 92 / 75 | 67 / 42 / 17 |
| + the land kingdoms' Upland and Polar guards lower, settling with 12 | 75 / 0 / 58 | 58 / 58 / 50 | 75 / 33 / 0 | 100 / 100 / 50 | 67 / 33 / 25 |
| + the Microworld's Upland and Polar guards lower | | | 75 / 50 / 17 | | |
| + Flora's gUp1 14 → 17, gBor1 9 → 11 | | | | 100 / 83 / 25 | |
| chosen (the last row's data; 48 seeds) | 50 / 8 / 35 | 50 / 56 / 48 | 63 / 52 / 15 | 100 / 90 / 19 | 63 / 25 / 21 |

**Where it landed** (48 seeds: seeds 1–24 of the table above and seeds 25–48, `--from 25 --seeds 24`; Arthropods / Sea Dwellers / Microworld / Flora / Reptiles): good Medium 50 / 50 / 63 / 100 / 63 %, good Hard 8 / 56 / 52 / 90 / 25 %, decent Medium 35 / 48 / 15 / 19 / 21 %, decent Hard 23 / 33 / 42 / 0 / 2 %. Inside the goals: decent Medium for the Arthropods, the Sea Dwellers and the Reptiles; good Hard for the Reptiles (and the Microworld, 52 %, at the edge); Easy won 100 % by good and decent on every kingdom; good ≥ decent on Medium for every kingdom; passive and stayHome 0 % on every difficulty; lazy 0 % on Medium and Hard. The two halves differ a lot (good Arthropods Medium: seeds 1–24 67 %, 25–48 33 %): each seed is its own map, and only the 48-seed row is a measure.

**Still out, and why.**
- **good Medium is under 70 % for four kingdoms** (Arthropods 50, Sea Dwellers 50, Microworld 63, Reptiles 63 %). The lost games end with two biomes of three (Arthropods: the lake and the desert; Sea Dwellers: the lake and one more water biome; Microworld: the boreal coast and the desert; Reptiles: the desert and the Upland): the third biome (the Upland or the Polar Forest for the land kingdoms, the Boreal Sea or Panthalassa for the Sea Dwellers) is reached too late or not at all. The guards there are already lower for these kingdoms; lowering them more helped the 12-seed rows by 10–20 points and the next 12 seeds took it back. The bot's economy is short all game: nitrogen stays at 0–16 and carbon under 100 (a Reptiles game, seed 1: N 3 on day 10, 0 on day 37), while DNA piles up to 16–24 by the end for want of Nests. The next levers are the nitrogen (the Lake Mud's yield, the start's N 25) and the bot's order (the land Leader takes side goals — wax, rock, salt, trehalose, two litters — before its second site: its first land colony is on day 30–37 for the Arthropods and the Sea Dwellers) and a third Leader or an earlier Incubator, not the guards.
- **Flora wins too much as good** (100 % Medium, 90 % Hard) while decent Flora wins 19 % of Medium and none of Hard. Flora's good bot takes four biomes in most games (the desert on day 24, the boreal coast, the lake, the Upland): its plants win the land fights with a margin, and good waits for sure battles, so higher guards cut decent first (gUp1 14 → 17 cut decent 50 → 25 % on 12 seeds and good not at all). As 12g's decent Flora (the other way round), it needs a lever that touches only the careful plan (Flora's Nest growth or the Meadow's Sugar in chapter 4), not the guards.
- **Hard is easier than Medium in three rows**: good Sea Dwellers (56 % against 50 %), decent Microworld (42 % against 15 %), and decent Arthropods are close (23 % against 35 %). Hard's guards are × 1.2 and its calendar is drier, but the Sea Dwellers' water routes and the Microworld's boreal coast do not care about dry weeks; why Hard wins more was not read in this session's logs (with 48 seeds a row moves by about 7 points, so part of it is noise).
- **good Arthropods on Hard: 8 %** (the goal 25–50 %): they end with the lake and the desert in 44 of 48 games; the Upland's Placerias (6 × 1.2) and the Polar Forest stop their level 3 army.
- **thirsty wins as often as decent** (Medium: 38 / 58 / 17 / 25 / 29 %, the goal 0–20 %; decent 50 / 50 / 21 / 25 / 29 % on the same seeds). In the game as built a colony's Water feeds only its Meadow's Sugar (13c), and a Leader without ☀ that does not drink only moves slower in the desert: the win (life in K biomes at the end) does not depend on either. decent drank 0–6 times a game on Medium and built 0–0.4 Roots a game; the Cycad Garden was never built in the table: in the games read the colony had Water 4–6 a day (the Reptiles' desert site lies by a waterhole), enough for the Meadow of level 1–2 it had, so it was never dry enough to ask for it. For thirsty to lose more, Water must cost something that counts at the end, and chapter4.md › 15 says a dry week never takes a stack — a design question for the owner (a row added there), not a number of the balance.
- **lazy wins Easy with Flora and the Reptiles** (100 %, the run prints it as a NOTE, not a failure): Easy needs two biomes, and their base forms live in two biomes that stay (Flora: the desert and the boreal coast; the Reptiles: the desert and the Upland, ☀ is their trait). Medium and Hard (three biomes) lazy never wins. On Explorer this is the intended easy way (chapter4.md › 11: "a town in the Red Desert … and one more biome").
- **Run time** (Risk 2): a chapter 4 game takes about 25 s on one core (most of it in `findPath` for the walks); the 24-seed table (2160 games) ran 33 minutes on 22 threads, seeds 25–48 of good and decent 12 minutes. All profiles ran 24 seeds, as 12g's slow profiles did; good and decent got 48.

**The mistakes of chapter 4** (`mistakes-check.js --ch 4`, the part "Mistakes of chapter 4" below; 6 seeds a cell, so a cell moves by 17–33 points). Every mistake is won on Easy by every kingdom (100 %). **noTown** costs nothing: in chapter 4 a settlement in a biome that stays counts as well as a town, so the Town Hall is a comfort (hiring at the front), not a condition; the threat card says from day 3 that the capital dies with the rift. **dryColony** (no Roots, no Cycad Garden, no drinks) costs at most a game in 6, for the reason thirsty wins as decent does (above); the Meadow card says "short of Water. Build Roots." in a dry week. **saltFlat** costs the Reptiles a third of their Medium games (their land army is their only one, and the drowned settlers were the third biome's); the site card names the lake and the ⚗ of the end, but not the day of the Long Rain: a line "On day 30 the Long Rain floods it: land creatures here drown" on the site card is a possible UI step (13f). **noAcidLake** is a big loss for the Arthropods and the Sea Dwellers (0 % of Medium: the lake was their first biome) and the Microworld; the site card names ⚗. **wadiWait** (land Leaders stand still in every wet week) is a big loss for the Arthropods and the Reptiles (0 %), whose land Leader is their settler; the weather chip says how long the week stays wet ("dry in 7 d").

### Session 13h: the chapter 4 table after the playtest

The table above is `bot.js --ch 4 --md` again (24 seeds a row) after 13h's fixes; nothing of the balance was tuned. Rows that moved against the table 13g left in this file (one game is 4 points): good Arthropods Medium 67 → 54 %, good Microworld Medium 75 → 67 %, good Reptiles Medium 63 → 75 %, good Arthropods Hard 17 → 21 %, good Microworld Hard 58 → 63 %, good Flora Hard 88 → 96 %, good Reptiles Hard 33 → 42 %, decent Arthropods Medium 50 → 42 %, decent Reptiles Medium 29 → 33 % (the others within a game). **Why: not 13h.** 13h changed the goal line, the cards and texts (the bot reads none of them) and three sim functions whose results the bot does not act on (`wayToAtom`'s Exchange way, `canHire`'s text, the new `siteZone`). The rows good Arthropods Medium and good Reptiles Medium were run on 13g's committed code and on 13h's: the same 54 % and 75 % on both. So the table 13g wrote into this file was run before 13g's last change; its text above quotes the final 48-seed numbers (good Medium 50 / 50 / 63 / 100 / 63 %), which the new 24-seed rows match within two or three games. The goals still not reached are 13g's (the NOTE lines): good Medium under 65 % for the Arthropods and the Sea Dwellers, Flora above 90 %, thirsty as decent.

### Balance 4-5

The table above was run after the balance session "balance 4-5" (the Flora rows once more after its last change); what changed and why is in "Balance 4-5: chapters 4 and 5" after chapter 5's part. Since then it is run after "balance 4-5b" (the section "Balance 4-5b" after chapter 5's part).

<!-- bot ch5 -->

## The bot: chapter 5 to its end

Written by `node kingdoms-of-life/tools/bot.js --ch 5 --md` (24 seeds a row; each seed plays its own reshuffled map of chapter 5). Five kingdoms. The profiles are chapter 4's, with the rules of chapter 5 (spec/chapter5.md › 13): the capital in the Delta counts when 8 creatures of its garrison live in the dark (🌑), so its first 🌑 creature is hired into the garrison first (its variant before any other); a settlement is founded with creatures that live there now and in the dark at the end; the Lowland, land now and sea after the High Sea, is settled before it only with creatures of both realms that live in the dark; a land army whose site lies on the far side after the High Sea drifts on the raft (its guard first); the plan weighs the guards on the way to a site and hires the settlers they will cost on top, and a Leader that set out goes on while it has 8 settlers; chlorophyll, melanin and sucrose go on the Leaders; from the asteroid's warning good builds nothing after the core. No town (the capital lives). lazy never evolves; passive never settles; bigGarrison plays as good but never sees the 🌑 of the end (the biggest creatures in the garrisons); lateDark plays as good but sees the 🌑 only from the impact (spec/chapter5.md › 13.7; 14g used the asteroid's warning, a week before it). "🌑 at home": the day the capital's garrison had 8 creatures that live in the dark. The days are the average of the games that reached them (in brackets how many did, when not all).

| profile | kingdom | difficulty | win | stars | biomes / K | 🌑 at home, day | second Leader, day | first land colony, day | raft drifts | settled (lost to hunters) | battles won / lost | the catastrophe left life in |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| good | arthropods | easy | 100 % | 2 | 3 / 2 | 1 | 7.3 | — | 0 | 2 (0) | 9 / 0 | delta+chalkSea+lowland ×24 |
| good | arthropods | medium | 79 % | 0.8 | 2.8 / 3 | 2 | 12.6 | — | 0 | 1.8 (0) | 6.2 / 0.1 | delta+lowland+chalkSea ×10, delta+chalkSea+lowland ×8 |
| good | arthropods | hard | 25 % | 0.3 | 2.1 / 3 | 3 | 16 | — | 0 | 1.1 (0) | 4.3 / 0 | delta+chalkSea ×13, delta+lowland+chalkSea ×5 |
| good | sea | easy | 100 % | 2 | 3 / 2 | 1 | 10.7 | — | 0 | 2 (0) | 3.5 / 0 | delta+chalkSea+polarSea ×24 |
| good | sea | medium | 88 % | 0.9 | 2.9 / 3 | 2 | 12.5 | — | 0 | 2 (0.1) | 3.4 / 0.1 | delta+lowland+polarSea ×13, delta+lowland+chalkSea ×5 |
| good | sea | hard | 50 % | 0.5 | 2.5 / 3 | 3 | 14.3 | — | 0 | 1.5 (0) | 2.8 / 0 | delta+lowland ×10, delta+lowland+chalkSea ×8 |
| good | micro | easy | 100 % | 2 | 3.3 / 2 | 1 | 11 | 19.5 (13) | 0 | 2.3 (0) | 4.7 / 0 | delta+chalkSea+polarSea ×11, delta+lowland+chalkSea ×5 |
| good | micro | medium | 92 % | 1.6 | 3.7 / 3 | 1 | 12.6 | 41.9 (21) | 0 | 2.7 (0) | 7.9 / 0 | delta+lowland+conifer5+chalkSea ×6, delta+lowland+conifer5 ×4 |
| good | micro | hard | 79 % | 1 | 3 / 3 | 1 | 14.3 | 45 | 0 | 2 (0) | 7 / 0 | delta+lowland+polar5 ×6, delta+polar5 ×5 |
| good | flora | easy | 100 % | 2 | 3.1 / 2 | 1 | 8.3 | 15 | 0 | 2.1 (0) | 5.1 / 0 | delta+lowland+conifer5 ×10, delta+lowland+polar5 ×7 |
| good | flora | medium | 58 % | 0.7 | 2.7 / 3 | 1 | 14 | 39.4 | 0 | 1.7 (0) | 4.5 / 0 | delta+polar5 ×8, delta+polar5+conifer5 ×6 |
| good | flora | hard | 25 % | 0.3 | 2.3 / 3 | 1 | 18.5 | 46.8 | 0 | 1.3 (0) | 3.8 / 0 | delta+polar5 ×10, delta+conifer5 ×8 |
| good | reptiles | easy | 100 % | 2 | 3.4 / 2 | 1 | 9 | 25.9 | 0 | 2.4 (0) | 7.2 / 0 | delta+conifer5+gondwana+polar5 ×5, delta+conifer5+gondwana ×3 |
| good | reptiles | medium | 75 % | 0.8 | 2.8 / 3 | 2 | 18.2 | 27.9 | 0 | 1.8 (0) | 6.7 / 0 | delta+gondwana+polar5 ×6, delta+conifer5+polar5 ×6 |
| good | reptiles | hard | 50 % | 0.5 | 2.5 / 3 | 3 | 19.6 | 29.3 (23) | 0 | 1.5 (0) | 6.5 / 0 | delta+conifer5 ×8, delta+gondwana+polar5 ×6 |
| decent | arthropods | easy | 100 % | 2 | 3 / 2 | 1 | 9 | — | 0 | 2 (0) | 6.3 / 0 | delta+chalkSea+lowland ×22, delta+chalkSea+deep5 ×2 |
| decent | arthropods | medium | 100 % | 1.1 | 3.1 / 3 | 2 | 13.3 | — | 0 | 2.1 (0) | 7.3 / 0.1 | delta+chalkSea+lowland ×17, delta+lowland+chalkSea ×4 |
| decent | arthropods | hard | 71 % | 0.7 | 2.7 / 3 | 3 | 19 | — | 0 | 1.7 (0) | 6.9 / 0.1 | delta+chalkSea+lowland ×17, delta+chalkSea ×6 |
| decent | sea | easy | 100 % | 2 | 3 / 2 | 1 | 9.2 | — | 0 | 2 (0) | 5 / 0 | delta+chalkSea+polarSea ×21, delta+polarSea+chalkSea ×3 |
| decent | sea | medium | 50 % | 0.6 | 2.6 / 3 | 2 | 12.2 | — | 0 | 1.6 (0) | 4.5 / 0 | delta+chalkSea ×9, delta+chalkSea+lowland ×7 |
| decent | sea | hard | 8 % | 0.1 | 2 / 3 | 3 | 14.3 | — | 0 | 1 (0) | 2.5 / 0 | delta+polarSea ×8, delta+chalkSea ×6 |
| decent | micro | easy | 100 % | 2 | 3.5 / 2 | 1 | 10.1 | 21.5 (17) | 0 | 2.5 (0) | 7.5 / 0 | delta+chalkSea+polarSea+lowland ×8, delta+chalkSea+polarSea ×7 |
| decent | micro | medium | 96 % | 1.2 | 3.2 / 3 | 1 | 15 | 46.6 (23) | 0 | 2.2 (0) | 6.6 / 0 | delta+lowland+conifer5 ×12, delta+polarSea+polar5+lowland ×6 |
| decent | micro | hard | 58 % | 0.6 | 2.6 / 3 | 1 | 19 | 47 (15) | 0 | 1.6 (0) | 5.1 / 0 | delta+chalkSea ×9, delta+lowland+polar5 ×6 |
| decent | flora | easy | 100 % | 2 | 3 / 2 | 1 | 10.9 | 21.9 | 0 | 2 (0) | 4.3 / 0 | delta+lowland+conifer5 ×15, delta+lowland+polar5 ×4 |
| decent | flora | medium | 83 % | 0.8 | 2.8 / 3 | 1 | 13.9 | 28.9 | 0 | 1.8 (0) | 4.6 / 0.2 | delta+lowland+conifer5 ×18, delta+lowland+polar5 ×2 |
| decent | flora | hard | 17 % | 0.2 | 2.2 / 3 | 1 | 19.2 | 46.8 | 0 | 1.2 (0) | 3 / 0 | delta+conifer5 ×17, delta+polar5+conifer5 ×4 |
| decent | reptiles | easy | 100 % | 2 | 3.1 / 2 | 1 | 9 | 23.3 | 0 | 2.1 (0) | 6.5 / 0 | delta+gondwana+conifer5 ×9, delta+conifer5+polar5 ×7 |
| decent | reptiles | medium | 42 % | 0.6 | 2.5 / 3 | 2 | 18.3 | 33.3 (22) | 0 | 1.5 (0) | 6.6 / 0 | delta+conifer5 ×7, delta+conifer5+polar5 ×3 |
| decent | reptiles | hard | 8 % | 0.1 | 1.9 / 3 | 3 | 20.9 | 41.6 (19) | 0 | 0.9 (0) | 5.7 / 0.2 | delta+conifer5 ×13, delta ×5 |
| lazy | arthropods | easy | 0 % | 0 | 0 / 2 | — | 9 | — | 0 | 0 (0) | 4.3 / 0 | none ×24 |
| lazy | arthropods | medium | 0 % | 0 | 0 / 3 | — | 14 | — | 0 | 0 (0) | 3.3 / 0.5 | none ×24 |
| lazy | arthropods | hard | 0 % | 0 | 0 / 3 | — | 20 | — | 0 | 0 (0) | 4.6 / 0 | none ×24 |
| lazy | sea | easy | 0 % | 0 | 0 / 2 | — | 9 | — | 0 | 0 (0) | 0.3 / 0 | none ×24 |
| lazy | sea | medium | 0 % | 0 | 0 / 3 | — | 14 | — | 0 | 0 (0) | 0 / 0 | none ×24 |
| lazy | sea | hard | 0 % | 0 | 0 / 3 | — | 20 | — | 0 | 0 (0) | 0 / 0 | none ×24 |
| lazy | micro | easy | 100 % | 2 | 3 / 2 | 1 | 11.5 | — | 0 | 2 (0) | 1.5 / 0 | delta+chalkSea+lowland ×24 |
| lazy | micro | medium | 0 % | 0 | 2 / 3 | 1 | 17 | — | 0 | 1 (0) | 4 / 0 | delta+lowland ×24 |
| lazy | micro | hard | 0 % | 0 | 2 / 3 | 1 | 19.3 | — | 0 | 1 (0) | 3.1 / 0 | delta+lowland ×24 |
| lazy | flora | easy | 96 % | 1 | 2 / 2 | 1 | 8 | 56.9 (23) | 0 | 1 (0) | 3.3 / 0.1 | delta+conifer5 ×23, delta ×1 |
| lazy | flora | medium | 0 % | 0 | 2 / 3 | 1 | 13 | 47.2 | 0 | 1 (0) | 3.9 / 0 | delta+conifer5 ×24 |
| lazy | flora | hard | 0 % | 0 | 2 / 3 | 1 | 19 | 47.3 | 0 | 1 (0) | 3.9 / 0 | delta+conifer5 ×24 |
| lazy | reptiles | easy | 0 % | 0 | 0 / 2 | — | 9 | — | 0 | 0 (0) | 1.5 / 0 | none ×24 |
| lazy | reptiles | medium | 0 % | 0 | 0 / 3 | — | 17 | — | 0 | 0 (0) | 1.1 / 0 | none ×24 |
| lazy | reptiles | hard | 0 % | 0 | 0 / 3 | — | 21 | — | 0 | 0 (0) | 1.1 / 0 | none ×24 |
| passive | arthropods | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 (0) | 0.1 / 0 | none ×24 |
| passive | arthropods | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 (0) | 0 / 0 | none ×24 |
| passive | arthropods | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 (0) | 0 / 0 | none ×24 |
| passive | sea | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 (0) | 0.3 / 0 | none ×24 |
| passive | sea | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 (0) | 0 / 0 | none ×24 |
| passive | sea | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 (0) | 0 / 0 | none ×24 |
| passive | micro | easy | 0 % | 0 | 1 / 2 | 1 | — | — | 0 | 0 (0) | 0.3 / 0 | delta ×24 |
| passive | micro | medium | 0 % | 0 | 1 / 3 | 1 | — | — | 0 | 0 (0) | 0 / 0 | delta ×24 |
| passive | micro | hard | 0 % | 0 | 1 / 3 | 1 | — | — | 0 | 0 (0) | 0 / 0 | delta ×24 |
| passive | flora | easy | 0 % | 0 | 1 / 2 | 1 | — | — | 0 | 0 (0) | 1.5 / 0 | delta ×24 |
| passive | flora | medium | 0 % | 0 | 1 / 3 | 1 | — | — | 0 | 0 (0) | 1.1 / 0 | delta ×24 |
| passive | flora | hard | 0 % | 0 | 1 / 3 | 1 | — | — | 0 | 0 (0) | 1.1 / 0 | delta ×24 |
| passive | reptiles | easy | 0 % | 0 | 0 / 2 | — | — | — | 0 | 0 (0) | 1.5 / 0 | none ×24 |
| passive | reptiles | medium | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 (0) | 1.1 / 0 | none ×24 |
| passive | reptiles | hard | 0 % | 0 | 0 / 3 | — | — | — | 0 | 0 (0) | 1.1 / 0 | none ×24 |
| bigGarrison | arthropods | easy | 0 % | 0 | 0 / 2 | 45.4 (21) | 8 | 25.1 | 0 | 2 (0) | 7.2 / 0 | none ×23, delta ×1 |
| bigGarrison | arthropods | medium | 0 % | 0 | 0 / 3 | 43.2 (22) | 10 | 35.6 | 0 | 3.1 (0) | 6.9 / 0 | none ×24 |
| bigGarrison | arthropods | hard | 0 % | 0 | 0 / 3 | — | 19 | 46.8 | 0 | 2.7 (0) | 7.3 / 0 | none ×24 |
| bigGarrison | sea | easy | 0 % | 0 | 0.8 / 2 | 3.3 | 10.7 | 23 (7) | 0 | 2.3 (0) | 4.8 / 0 | polarSea ×17, none ×6 |
| bigGarrison | sea | medium | 0 % | 0 | 0.7 / 3 | 4 | 11.8 | 44 (19) | 0 | 3.3 (0) | 8 / 0 | none ×9, polarSea ×7 |
| bigGarrison | sea | hard | 4 % | 0 | 0.5 / 3 | 16.5 | 14.3 | 46.3 (21) | 0 | 3 (0.1) | 6.3 / 0 | none ×14, delta ×6 |
| bigGarrison | micro | easy | 100 % | 1.1 | 2.1 / 2 | 3 | 10.5 | 25 (3) | 0 | 2.1 (0) | 3.6 / 0 | delta+polarSea ×21, delta+polarSea+lowland ×3 |
| bigGarrison | micro | medium | 75 % | 1.2 | 3.1 / 3 | 4 | 13.1 | 46.1 (20) | 0 | 2.6 (0) | 8 / 0 | delta+chalkSea+lowland+conifer5 ×3, chalkSea+lowland+polar5 ×2 |
| bigGarrison | micro | hard | 46 % | 0.5 | 2.4 / 3 | 5 | 14.3 | 46.8 (21) | 0 | 2 (0) | 6.7 / 0 | delta+lowland+conifer5 ×6, delta+conifer5 ×5 |
| bigGarrison | flora | easy | 88 % | 0.9 | 1.9 / 2 | 2.9 | 8.3 | 13.2 | 0 | 2 (0) | 5.5 / 0 | lowland+conifer5 ×11, lowland+polar5 ×9 |
| bigGarrison | flora | medium | 0 % | 0 | 1.1 / 3 | 4 | 23.3 | 47 | 0 | 1.2 (0) | 4.2 / 0 | conifer5 ×11, polar5 ×9 |
| bigGarrison | flora | hard | 4 % | 0 | 1.1 / 3 | 5 | 23.8 | 46.9 | 0 | 1.2 (0) | 4.5 / 0 | polar5 ×10, conifer5 ×5 |
| bigGarrison | reptiles | easy | 4 % | 0 | 0.9 / 2 | 3.5 | 9 | 17.4 | 0 | 2.4 (0) | 7.1 / 0 | polar5 ×18, none ×4 |
| bigGarrison | reptiles | medium | 8 % | 0.1 | 1.1 / 3 | 5 | 22 | 17.9 | 0 | 2.2 (0) | 6.6 / 0 | gondwana ×7, none ×5 |
| bigGarrison | reptiles | hard | 4 % | 0 | 1 / 3 | 6 | 20 (23) | 34 | 0 | 1.8 (0) | 6.2 / 0 | polar5 ×9, gondwana ×5 |
| lateDark | arthropods | easy | 100 % | 1.9 | 2.9 / 2 | 46.5 | 8 | 25.1 | 0 | 4.5 (0) | 8.2 / 0 | delta+chalkSea+lowland ×22, delta+chalkSea ×2 |
| lateDark | arthropods | medium | 0 % | 0 | 1.1 / 3 | 44 | 10 | 26.2 (13) | 0 | 2.6 (0) | 6.5 / 0 | delta ×22, delta+lowland ×2 |
| lateDark | arthropods | hard | 0 % | 0 | 1.4 / 3 | 44 | 19 | — | 0 | 1.3 (0) | 5 / 0 | delta ×15, delta+chalkSea ×7 |
| lateDark | sea | easy | 100 % | 2 | 3 / 2 | 1 | 10.4 | 26.4 (17) | 0 | 4.2 (0) | 7.2 / 0 | delta+polarSea+chalkSea ×23, delta+chalkSea ×1 |
| lateDark | sea | medium | 46 % | 0.5 | 2.3 / 3 | 18.7 | 12.4 | 29 (1) | 0 | 2.6 (0) | 6.9 / 0 | delta+chalkSea ×5, delta+polarSea ×4 |
| lateDark | sea | hard | 29 % | 0.3 | 2.3 / 3 | 19.3 | 14.3 | — | 0 | 1.9 (0) | 5.7 / 0 | delta+chalkSea ×17, delta+chalkSea+lowland ×5 |
| lateDark | micro | easy | 100 % | 2 | 3.5 / 2 | 1 | 11 | 20 (15) | 0 | 2.6 (0) | 4.8 / 0 | delta+chalkSea+polarSea ×9, delta+chalkSea+polarSea+lowland ×6 |
| lateDark | micro | medium | 92 % | 1.4 | 3.5 / 3 | 1 | 12.2 | 39.5 (21) | 0 | 2.5 (0) | 7.8 / 0 | delta+lowland+polar5+chalkSea ×6, delta+lowland+chalkSea ×5 |
| lateDark | micro | hard | 88 % | 1.1 | 3.1 / 3 | 1 | 14.3 | 43.9 (21) | 0 | 2.1 (0) | 6.8 / 0 | delta+lowland+conifer5 ×8, delta+lowland+polar5 ×5 |
| lateDark | flora | easy | 100 % | 2 | 3.5 / 2 | 1 | 8.3 | 16.6 | 0 | 3.6 (0) | 6.1 / 0 | delta+lowland+polar5+conifer5 ×8, delta+lowland+conifer5+polar5 ×5 |
| lateDark | flora | medium | 4 % | 0 | 2 / 3 | 1 | 23.5 | 47.5 (23) | 0 | 2 (0) | 4.9 / 0 | delta+polar5 ×17, delta+conifer5 ×5 |
| lateDark | flora | hard | 17 % | 0.2 | 2.2 / 3 | 1 | 25 | 47.1 | 0 | 2.2 (0) | 5.6 / 0 | delta+polar5 ×17, delta+conifer5+polar5 ×3 |
| lateDark | reptiles | easy | 100 % | 1.8 | 2.9 / 2 | 1 | 9 | 15.2 | 0 | 3.4 (0) | 7.8 / 0 | delta+polar5+conifer5 ×11, delta+conifer5+polar5 ×6 |
| lateDark | reptiles | medium | 38 % | 0.4 | 2.3 / 3 | 21.2 | 36.9 | 13.4 | 0 | 3 (0) | 6.1 / 0 | delta+polar5 ×9, delta+conifer5 ×5 |
| lateDark | reptiles | hard | 13 % | 0.1 | 1.9 / 3 | 29.8 | 27.5 (20) | 22.2 | 0 | 2.4 (0) | 6 / 0 | delta+conifer5 ×9, delta+polar5 ×5 |

- Out of its range: good arthropods hard: win 25 % (the goal: 30 %–60 %)
- Out of its range: good micro medium: win 92 % (the goal: 70 %–90 %)
- Out of its range: good micro hard: win 79 % (the goal: 30 %–60 %)
- Out of its range: good flora medium: win 58 % (the goal: 70 %–90 %)
- Out of its range: good flora hard: win 25 % (the goal: 30 %–60 %)
- Out of its range: decent arthropods medium: win 100 % (the goal: 20 %–50 %)
- Out of its range: decent arthropods medium: win 100 % (the goal: below good Medium, 79 %)
- Out of its range: decent micro medium: win 96 % (the goal: 20 %–50 %)
- Out of its range: decent micro medium: win 96 % (the goal: below good Medium, 92 %)
- Out of its range: decent flora medium: win 83 % (the goal: 20 %–50 %)
- Out of its range: decent flora medium: win 83 % (the goal: below good Medium, 58 %)
- Out of its range: lazy micro easy: win 100 % (Easy: K 2, its base forms live in two biomes that stay)
- Out of its range: lazy flora easy: win 96 % (Easy: K 2, its base forms live in two biomes that stay)
- Out of its range: bigGarrison micro medium: win 75 % (the goal: 0 %–20 %)
- Out of its range: lateDark micro medium: win 92 % (the goal: under 50 %)

<!-- bot ch5 end -->

### Session 14g: the bot of chapter 5, and its first balance

Where 14a–14f left chapter 5: the bot played it only through the chapter 2 blocks. It sent both Leaders to the nearest sites, did not see the guards on its way, never used the raft, and hired no 🌑 creature on purpose. The first table of the new bot on 14f's data (6 seeds) was won 100 % by good and decent on Medium and Hard by every kingdom but the Reptiles (good Medium / good Hard / decent Medium 67 / 83 / 100 %): chapter 5 was too easy.

**The bot** (`tools/bot.js --ch 5`, blocks marked "chapter 5"; chapters 1–4 play as before: their `--quick` tables are the same as before the change), what spec/chapter5.md › 13 asks:

- **The dark** (13.1): the capital counts with 8 🌑 creatures in its garrison, so the line's first 🌑 form is evolved at home first (its variant before any other) and hired into the garrison; a settlement is founded only with creatures that live there now and in the dark at the end; good settles with 12.
- **The Lowland** (13.3): land now and sea after the High Sea, it is settled before pulse 1 only with creatures of both realms that live in the dark.
- **The guards on the way** (the chapter 4 lesson): the plan counts the guards whose zones lie on the path to a site (`wayGuards`: the path with the fog and the neutrals aside), weighs a site by them, and hires the settlers they will cost on top; on the way good fights a guard only when the battle is sure.
- **No coming home "to hire more"** (the chapter 4 lesson): a Leader that set out goes on while it still has 8 settlers (`out`, a hysteresis on the settle rule).
- **The raft** (13.3): a land army whose site lies on the far side after the High Sea walks to the raft (its guard first) and drifts; the table counts the drifts.
- **Light** (13.2): from the asteroid's warning good builds nothing after the core buildings (the Sugar is kept for the dark week).
- **Blueprints**: chlorophyll, melanin (only on a water Leader) and sucrose are assembled and equipped. No town (the capital lives).
- **Profiles**: `bigGarrison` plays as good but never sees the 🌑 of the end: it fills the capital with its biggest creatures (the highest Nest first, a form without 🌑 first where a Nest has both); `lateDark` plays as good but sees the 🌑 only from the asteroid's warning, a week before it (`--opt '{"lateDay":0}'`: only on the asteroid's day). spec/chapter5.md › 13.7 says "does nothing about the dark until the impact"; the task of 14g said "from the warning"; the table uses the warning.

**The data changed (old → new):** the guards of the middle sites (the owner's rule: Medium for a good player about 70 %, raised through the wild groups of the middle of the chapter). The base numbers (Medium, × the difficulty) are × 3 of 8.3's draft (the Lowland's and the far Polar site's × 2); `nFor` per kingdom; on Easy every one of them keeps its draft number (`nEasy`, new: the goal line of the newcomer, `TUTORIAL_CH5`, was made with it, and newbie-check item 12 failed 32 times with the stronger guards).

| Guard | Creature (8.3 draft) | New `n` | New `nFor` | Why |
|---|---|---|---|---|
| gS1, gS2, gQ1 (the Chalk Sea and the Polar Sea) | Stenopterygius 6; Squalicorax 8; Stenopterygius 8 | 18; 24; 24 | Sea Dwellers and Microworld 42; 56; 56 · Reptiles 12; 16; 16 | the water kingdoms' third biome (the Lowland is free after the High Sea: its land guard dies); the Sea Dwellers beat 18 Stenopterygius on day 22 and the Microworld beat 24 on day 9 |
| gF1, gF2, gP1 (the Conifer Forest and the Polar Forest) | Edmontosaurus 6; Triceratops 5; Edmontosaurus 6 | 18; 15; 18 | Flora and Microworld 24; 20; 24 · Reptiles 12; 10; 12 | the land kingdoms' two biomes of the home side; Flora won 100 % of Medium and Hard with × 3 |
| gLow (the Lowland, before the High Sea) | Leptoceratops 6 | 12 | Flora 24 · Reptiles 12 | Flora settled it on day 6–8 and kept it (its fern lives in both realms) |
| gP2 (the far Polar site) | Velociraptor 4, Edmontosaurus 4 | 8 + 8 | Flora 16 + 16 · Reptiles 8 + 8 | as gP1 |

**Not changed, and why.** **The days** (29 / 43 / 50, Easy 36 / 57 / 64): Easy is won by good and decent, and the losses on Medium end with two biomes of three, not for lack of days. **The prices and `unitCosts`**: the Sugar and the guards, not the price, set the hiring; a dearer 🌑 form would cut good as much as the profiles it should cut. **Light by difficulty** (10 / 5 / 0 %): the bot keeps its Sugar from the warning, and spendAll (no Sugar left on the asteroid's day, below) lost no game on Medium, so the dark week's Sugar is not what decides. **The hunters**: 0–0.3 settlements a game were lost to them.

**Tried** (6 seeds; good Medium / good Hard / decent Medium):

| setup | Arthropods | Sea | Microworld | Flora | Reptiles |
|---|---|---|---|---|---|
| the first chapter 5 bot, 14f's data | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 67 / 83 / 100 |
| the middle sites' guards × 2 | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 83 / 33 / 67 |
| × 3 (the Lowland and gP2 × 2), the Reptiles × 2 | 67 / 83 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 83 / 50 / 50 |
| + Flora × 4 on the land sites, Sea × 5, Microworld × 4 | | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 50 / 83 | |
| + the Sea Dwellers and the Microworld × 7 on the water sites (chosen) | | 100 / 83 / 67 | 100 / 100 / 100 | | |

**Where it landed** (24 seeds, the table above; Arthropods / Sea Dwellers / Microworld / Flora / Reptiles): good Medium 83 / 96 / 100 / 79 / 79 %, good Hard 92 / 79 / 100 / 38 / 67 %, decent Medium 100 / 71 / 100 / 54 / 58 %, decent Hard 83 / 71 / 71 / 17 / 38 %; Easy won 100 % by good and decent on every kingdom; bigGarrison Medium 0 / 8 / 92 / 4 / 4 %; lateDark Medium 0 / 71 / 96 / 83 / 63 %; lazy and passive 0 %, but the lazy Microworld (Easy 100, Medium 100, Hard 83 %: the run prints it as a FAIL) and the lazy Flora on Easy (100 %, a NOTE as chapter 4's). Inside the goals: good Medium for the Arthropods, Flora and the Reptiles; good Hard for Flora; bigGarrison for four kingdoms; lateDark for the Arthropods.

**Still out, and why.**
- **The Sea Dwellers and the Microworld win too much** (good Medium 96 / 100 %, good Hard 79 / 100 %, decent Medium 71 / 100 %). Three things make their third biome cheap, and none of them is a guard's number: (1) the Lowland is free after the High Sea (its land guard dies in the flood and no water guard comes, spec › 8.3 and 10.1 as designed), so a water kingdom needs only one guarded site besides the capital; (2) in the dark week the guards without 🌑 starve (9.2), the Stenopterygius of the Chalk Sea's and the Polar Sea's sites among them, so those sites open for 🌑 settlers in the last week; (3) their 🌑 forms are the ones they hire anyway (the Microworld's bacterium is its base form, the Sea Dwellers' sturgeon their first evolution), so the dark costs them nothing. Seven times the draft guards moved the Sea Dwellers by 17 points on Hard (6 seeds) and the Microworld not at all. For the owner (spec/chapter5.md › 15): a 🌑 guard (Squalicorax, or a crocodile) on one Chalk Sea site and on the Polar Sea site, or a water guard for the Lowland after the High Sea, would cut (1) and (2) for every kingdom; a dearer sturgeon or bacterium (`unitCosts`) would cut (3).
- **The lazy Microworld wins** Medium (100 %) and Hard (83 %): it never evolves, but its bacteria live in the water and in the dark, and the Lowland after the High Sea and a Chalk Sea site freed in the dark week are enough (the same (1) and (2)).
- **Hard is not harder for the Arthropods** (good 92 % against 83 % on Medium) and only a little for the Sea Dwellers: their third biome is the free Lowland, so × 1.2 on the guards does not touch it. The Reptiles' Hard (67 %) is 7 points over the goal.
- **decent wins as much as good with the Arthropods** (100 % Medium): its one guarded site, the Chalk Sea's, falls on its first trip. decent Flora (54 %) and the Reptiles (58 %) are a game or two over 50 %.
- **lateDark wins on Medium with the Microworld (96 %), Flora (83 %), the Sea Dwellers (71 %) and the Reptiles (63 %)**: a week from the warning is enough when the line's 🌑 form is a base form (the fern, the bacterium) or one evolved anyway (the sturgeon); the Reptiles' burrower Oryctodromeus is one evolution away. The Arthropods lose every game (their triops needs its Nest and DNA first). With 13.7's "until the impact" (`--opt '{"lateDay":0}'`) two of three games tried (Flora, the Sea Dwellers) were still won: in the dark week the starving guards open the sites to their 🌑 settlers.
- **bigGarrison Microworld wins 92 %**: most of its developed forms live in the dark (diatom, root web, mould, dinoflagellate), so its biggest creatures do too.
- **Run time**: a chapter 5 game takes 20–60 s on one core; the 24-seed table (2160 games) ran 112 minutes on 22 threads shared with other sessions.

**The mistakes of chapter 5** (`mistakes-check.js --ch 5`, the part "Mistakes of chapter 5" below; 6 seeds a cell). Every mistake is won on Easy by most kingdoms; where it is not (bigGarrison: Arthropods 0 %, Sea Dwellers 17 %, Reptiles 0 %; shelfOnly: Arthropods and Sea Dwellers 0 %), the game said so in time: the threat card from day 15 ("At the end your capital in the Delta lives on only with 8 creatures that live in 🌑 in its garrison: now 0."), the hint capital5 in week 5, the Reef Shelf's site card ("The Reef Shelf dies on day 44 (The asteroid): nothing can live there after it. Settle a biome that stays too.") and the hint impactRisk5. **lowlandLand** is a big loss for the Reptiles (33 % on Medium) after the site card's warning and the hint pulseRisk5; the others win it back. **spendAll** costs nothing: the Sugar of the dark week did not decide a game. **noRaft** costs at most a game in 6 (Flora): the bot's sites lie on the home side.

### Balance 4-5: chapters 4 and 5

The owner's rule: good Medium about 70 % (70–90 %), raised or lowered through the wild groups of the middle of the chapter; good Hard 30–60 % and below good Medium; decent Medium below good Medium; lazy and passive near 0 % on Medium and Hard; Easy almost always won. Rows are Arthropods / Sea Dwellers / Microworld / Flora / Reptiles, 24 seeds a row (one game is 4 points).

| row | chapter 4 before (13h) | chapter 4 after | chapter 5 before (14g) | chapter 5 after |
|---|---|---|---|---|
| good Easy | 100 everywhere | 100 everywhere | 100 everywhere | 100 everywhere |
| good Medium | 54 / 54 / 67 / 100 / 75 | 50 / 63 / 83 / 88 / 67 | 83 / 96 / 100 / 79 / 79 | 100 / 88 / 92 / 58 / 63 |
| good Hard | 21 / 58 / 63 / 96 / 42 | 50 / 50 / 71 / 63 / 42 | 92 / 79 / 100 / 38 / 67 | 67 / 50 / 79 / 25 / 46 |
| decent Easy | 100 everywhere | 100 everywhere | 100 everywhere | 100 everywhere |
| decent Medium | 42 / 46 / 21 / 25 / 33 | 67 / 46 / 46 / 0 / 25 | 100 / 71 / 100 / 54 / 58 | 100 / 50 / 96 / 83 / 54 |
| decent Hard | 33 / 42 / 29 / 0 / 8 | 17 / 38 / 71 / 8 / 33 | 83 / 71 / 71 / 17 / 38 | 88 / 8 / 58 / 17 / 38 |
| lazy Medium / Hard | 0 everywhere | 0 everywhere | 0 but the Microworld 100 / 83 (a FAIL) | 0 everywhere |
| lazy Easy | Flora, Reptiles 100 (a NOTE) | the same | Microworld, Flora 100 (a NOTE) | Microworld 100, Flora 96 (a NOTE) |
| passive, stayHome | 0 everywhere | 0 everywhere | 0 everywhere | 0 everywhere |
| thirsty Medium (ch. 4) | 42 / 46 / 13 / 25 / 33 | 75 / 50 / 42 / 0 / 25 | | |
| bigGarrison Medium (ch. 5) | | | 0 / 8 / 92 / 4 / 4 | 0 / 0 / 75 / 0 / 4 |
| lateDark Medium (ch. 5) | | | 0 / 71 / 96 / 83 / 63 (from the warning) | 0 / 46 / 92 / 4 / 33 (from the impact) |

**Chapter 4, first the bot.** The table of 13h was run again before any change (good and decent, Medium and Hard): the same numbers to the game. 14g's two bot fixes — the guards on the way counted in the plan and their losses hired on top, and no coming home "to hire more" (a Leader that set out goes on while it has 8 settlers) — ran in chapter 5 only; they now run in chapter 4 too (`WAY` in tools/bot.js; `--opt '{"noWay4":true}'` plays as before). With them alone (12 seeds) good Medium was 58 / 67 / 100 / 100 / 67 % and good Hard 25 / 50 / 75 / 83 / 33 %: the Microworld and the Sea Dwellers gained most.

**Chapter 4, the data** (`nFor` in data/maps/ch4.js; spec/chapter4.md › 8.3 lists them):

| Guard | 13g `nFor` | New `nFor` | Why |
|---|---|---|---|
| gDes1, gDes2 (the Red Desert) | Flora 11; 9 | Flora 13; 11 | Flora won 100 % of Medium and 96 % of Hard |
| gUp1 (Conifer Upland) | Flora 17 · Reptiles 5 · Microworld 4 · Arthropods 6 | Flora 22 · Reptiles 4 · Microworld 5 · Arthropods 4 | the same for Flora; the Microworld won 100 % with the new bot; the Arthropods and the Reptiles end with two biomes without the Upland or the Polar Forest |
| gPol1 (Polar Forest) | Flora 15 · Reptiles 6 · Microworld 6 · Arthropods 8 | Flora 20 · Reptiles 5 · Microworld 8 · Arthropods 5 | as gUp1 |
| gPol2 | Flora 12 + 9 · Reptiles 5 + 3 · Microworld 5 + 4 · Arthropods 6 + 5 | Flora 16 + 12 · Reptiles 5 + 3 · Microworld 7 + 5 · Arthropods 4 + 3 | as gUp1 |
| gBor1 (Boreal site 1) | Sea 4 + 4 · Flora 11 + 11 | Arthropods 4 + 4 too | the Arthropods' land Leader crosses its zone on the way north and lost 21–23 of 27–29 creatures there (seeds 1–4) |
| gBor2 | Sea 10 · Flora 21 | Flora 26 | Flora |

gBor1 was also tried at 14 + 14 for Flora: newbie-check failed (Flora's goal line on Easy goes to the Boreal Sea, and its tutorial said "the guard is strong" on day 2 while the act could be done), so it stays 11 + 11; the Flora rows of the table were run again after that.

**Chapter 5, the data** (the decision of spec/chapter5.md › 15, taken; data/maps/ch5.js, › 8.3):

| Guard | 14g | New | Why |
|---|---|---|---|
| gS1 (Chalk Sea site 1) | 18 Stenopterygius (Sea Dwellers, Microworld 42; Reptiles 12) | 5 Squalicorax (Sea Dwellers 15, Microworld 24, Reptiles 3; Easy 2) | Squalicorax eats dead things: it lives through the dark week, so the site does not open for 🌑 settlers then (gS2 was Squalicorax already) |
| gQ1 (the Polar Sea's site) | 24 Stenopterygius (56; 16) | 7 Squalicorax (Sea Dwellers 20, Microworld 30, Reptiles 5; Easy 2) | the same |
| gLowSea (new: the Lowland after the High Sea) | — (the Lowland was free) | 4 Deinosuchus (Arthropods 3, Sea Dwellers 9, Microworld 14; Easy 2), `from: 1` | the crocodiles move in when the High Sea floods the Lowland (sim/chapter.js `guardsCome`; not when the site is settled); they wait out the dark |
| gLow (the Lowland before the High Sea) | 12 Leptoceratops (Reptiles 12, Flora 24) | Microworld 24 too | the Microworld's bacteria live in both realms and in the dark: it took the Lowland on day 22–24, before the flood, past the land guard |
| gF1, gF2, gP1, gP2 (the forest sites) | Edmontosaurus, Triceratops (Microworld 24, 20, 24) | Microworld 32, 27, 32; + 3 Repenomamus (Microworld 12, Flora 4, Reptiles 2; Easy 1) | the Microworld won 100 % of Hard by settling the forest sites on day 46–49, after their guards starved in the dark week; Repenomamus burrows and lives through the dark, so a site there needs a fight even then. It also stops lateDark (Flora 83 → 4 %, the Reptiles 63 → 33 %) |

The tries (6 seeds; good Medium / good Hard unless said): the three 🌑 guards with the first numbers (Sea Dwellers, Microworld × 2.4 of the base): Sea Dwellers 100 / 100, Microworld 100 / 100, lazy Microworld 100 / 100 (it beat gS1 with 93 bacteria and lost 40, and gLowSea with 46 and lost 22); Sea Dwellers and Microworld × 4: Sea Dwellers 50 / 0, lazy Microworld 0 / 0, good Microworld still 100 / 100 (the forest sites in the dark week); the Sea Dwellers back to × 3: 83 / 50; + the Repenomamus with Flora 6 and the Reptiles 5: Flora 67 / 33, the Reptiles 33 / 33 (6 seeds), so Flora 4 and the Reptiles 2 in the table. `lateDark` sees the 🌑 only from the impact now, as spec › 13.7 says (`--opt '{"lateDay":7}'`: 14g's warning). `nEasy` stays on every stack 14g gave it and on the new ones, so Easy and the newcomer's goal line work (newbie-check ok).

**Where it is in range now.** Chapter 4: good Medium for the Microworld (83 %) and Flora (88 %); good Hard for the Arthropods, the Sea Dwellers and the Reptiles. Chapter 5: good Medium for the Sea Dwellers (88 %); good Hard for the Sea Dwellers (50 %) and the Reptiles (46 %); Hard is below Medium for every kingdom (the Arthropods 100 → 67 %; 14g had 92 % on Hard against 83 % on Medium); the lazy Microworld loses Medium and Hard (the FAIL is gone); lateDark loses Medium for four kingdoms (the goal: under 50 %); bigGarrison for four.

**Still out, and why.**
- **Chapter 4, the Arthropods: good Medium 50 %, and decent wins more (67 %).** Their losses end with the lake and the desert; the third biome (the Polar Forest) comes late. Lower Upland and Polar guards (4–5 Placerias, 5 Lystrosaurus) did not lift good: the good bot spends its days on side goals (wax, rock, salt, two litters) before the second site, which decent does not take. The next lever is the good bot's order (fewer side goals for the land Leader in chapter 4), not a guard.
- **Chapter 4: the Sea Dwellers 63 % and the Reptiles 67 % on Medium** (75 % before for the Reptiles: their Hard 42 % is in range); **the Microworld's Hard 71 %** and **Flora's Hard 63 %** a few games over 60 %; **decent Flora 0 %** (its decent plan meets Flora's higher guards first: 13g's lever, a Flora-only cost in the economy, still holds); **thirsty as decent** (› 15 of chapter4.md: Water decides no win).
- **Chapter 5, the Arthropods win Medium 100 % (decent too).** Their three biomes are the Delta, the Chalk Sea and the Lowland, and the Arthropods' guards there are low (5 Squalicorax, 3 Deinosuchus): with more, Hard fell to 17 % on 6 seeds while Medium stayed 100 %. Medium and Hard differ in Light (5 / 0 %) and the start (× 1 / × 0.7) as much as in the guards, so a number that cuts Medium cuts Hard more. A next try: 4 Deinosuchus for the Arthropods with a dearer 🌑 form (`unitCosts`, Medium and Hard alike).
- **Chapter 5, the Microworld 92 / 79 %, decent 96 %, bigGarrison 75 %, lateDark 92 %**: its bacteria (level 1) live in the water, on land and in the dark, so its usual army is already the end's army; every guard number that stops it stops the lazy Microworld first (now 0 %). `unitCosts` for the bacterium (14g's third lever) is the next step.
- **Chapter 5, Flora 58 / 25 % and the Reptiles 63 / 46 % on good Medium** (79 % before): the Repenomamus on the forest sites cost them more than the 6 seeds showed; decent Flora wins more than good (83 %: decent's games end with delta+lowland+conifer5 — the Lowland settled with its fern —, good's mostly with delta+polar5, without the Lowland; not read further in this session). Flora's and the Reptiles' Repenomamus could go to 1, at the price of lateDark winning again.
- **Run time**: the chapter 4 table (2160 games) ran 48 minutes, the chapter 5 table 127 minutes, on a machine shared with other sessions.

### Session 16g: the targets of chapter 6, written before the runs

spec/chapter6.md › 11 and › 13 and the owner's rule ("Medium for a good player should be about 70 %, raised through the strength of the wild groups in the middle of the chapter"), for each of the six kingdoms (the Arthropods, the Sea Dwellers, the Microworld, Flora, the Reptiles, the Mammals) on its own:

| profile | Easy | Medium | Hard | why |
|---|---|---|---|---|
| good | 95 % or more | 75–90 % | 50–70 %, below Medium | › 11: the capital counts, every kingdom has a 🧊 form at level 1–2, two nitrogen sources are near |
| decent | won mostly | below good Medium | below good Medium | a thinking child without the good bot's care |
| lazy, passive | — | 0 % (a FAIL when won) | — | never evolves / never settles; the lazy Mammals may win Easy (all their base forms stand 🧊: a NOTE, as chapter 5's lazy Microworld) |
| bigGarrison | — | 0–20 % | — | never sees the end's 🧊: its biggest creatures fill the capital. Not for the Mammals: every Mammal stands 🧊, so they play as good |
| lateDark ("late 🧊") | — | under 50 % | — | starts the capital's 🧊 garrison only after the last warning (the hint `iceHome6`, a week before the end). Not for the Mammals (as bigGarrison) |
| noCoat | — | 0–20 % | — | never develops: the base forms of the five old kingdoms do not stand 🧊, so the capital cannot count. The Mammals' base forms stand 🧊 (16a's data rule), so noCoat Mammals may win, not above good |
| hungry | — | the Mammals: above 0 % and 15 points or more below good Medium; no creature ever lost to hunger | — | builds no Meadow and keeps no Sugar for the nights: hunger costs Attack (−2) and battles, never creatures (16c's rule) |
| swedenHome | — | 20–80 % | — | holds only the north (Europe, Scandinavia, the Steppe, the northern seas) and settles the Amber Forest first, blind to its ice sheet: fair when the game warns before the end and the north keeps four biomes that live (the Lake Forest, the Steppe, the Coastal Sea, the Polar Sea, and the Shelf after pulse 2) |

`mistakes-check --ch 6`: no 🧊 in the capital, no Sugar for warm blood, a settlement in Antarctica before pulse 1, the Prairie before the bridge — each won on Easy, or the game warns before it is too late.

### Session 16g: what changed and where it landed

Runs: the draft (8.3's guards, the new bot) with `--quick`, then the guards tried with `--tweak` files (6 seeds a row, good and decent of the kingdoms in question), the profiles with `--quick`, and the table below on 24 seeds (`--ch 6 --md`, 4042 s on 22 threads). Flora's rows were played again on 24 seeds (`--ch 6 --kingdom flora`, 588 s) after its last change (the musk oxen not for Flora) and put into the table by hand; the other kingdoms do not meet that guard's change.

**The draft** (6 seeds, good Easy / Medium / Hard): the Arthropods 100 / 100 / 100 %, the Sea Dwellers 100 / 67 / 0 %, the Microworld 100 / 100 / 100 %, Flora 83 / 83 / 100 %, the Reptiles 100 / 100 / 100 %, the Mammals 100 / 100 / 100 %: too easy for five kingdoms (the middle guards fall to the first army), Flora's Easy a FAIL (its Savanna site lost to the hunters again and again), the Sea Dwellers short of nitrogen (the Whale Pump's 4 walruses and the orca beat them; they waited at home days 8–37).

**What changed in the bot** (spec/chapter6.md › 14 "16g as built" (1)–(2)): the rules of › 13 (the capital's 🧊 creatures first, the Shelf before pulse 2 only with creatures of both stages, a week of warm blood's food kept, the Meadow first for the Mammals, fat and glycerol, Together's instincts in the bot's own battles, the Prairie only after pulse 2); a site lost to hunters is settled again next with 8 settlers more (Flora's and the Mammals' lost sites); the profiles noCoat, hungry, swedenHome.

**What changed in the data** (`data/maps/ch6.js`, Medium; × 0.7 Easy, × 1.3 Hard; Easy keeps the draft's numbers, `nEasy`):

| guard (site) | draft | 16g | `nFor` | why |
|---|---|---|---|---|
| gV1 (Savanna, far) | hipparion 10 | 20 | Flora 15, Microworld 22, Mammals 16 | the middle ring, the owner's rule; the Microworld's land army is strong |
| gV2 (Savanna, near) | gastornis 5 | 10 | Flora 8, Microworld 13 | the same |
| gK1, gQ1 (Coastal Sea, near Polar site) | walrus 3 | 5 | Sea Dwellers 2, Arthropods 4, Microworld 5 | the water ring; the Sea Dwellers are kin of the walrus and weak early |
| gK2 (Coastal Sea, far) | ringed seal 6 | 9 (alt walrus 2) | Arthropods 7 | the same |
| gB1 (near Shelf) | herring 12 | 24 (alt walrus 2) | Flora 12 | the same; Flora's third biome is this Shelf |
| gB1L (near Shelf, new, `from: 2`) | — | musk ox 3 | Arthropods 2; not for Flora (`notFor`) | the herring leave when the sea falls: the site is not free after pulse 2. Flora's settlers there could not beat even one musk ox (good Medium 17 %, 63 % without them) |
| gM1 (Steppe, near) | musk ox 3 | 6 | Mammals 4 | the middle ring |
| gJ1 (Rainforest, near) | megatherium 2 | 4 | Mammals 2 | the middle ring; the Mammals' goal line goes here first on Medium (newbie-check: the line said "wait" while the army could win) |
| gJ2 (Rainforest, far) | Darwinius 10 + megatherium 1 | 15 + 2 | — | the middle ring |
| gUp (Whale Pump) | walrus 4 + orca 1 | — (alt walrus 2, Easy 1) | — | the Sea Dwellers' only nitrogen: their kin's army there is smaller |

Not changed: the days, the prices, `unitCosts`, the hunters, the warm food (`WARM_FOOD`), hunger's Attack, the creatures.

**Where it landed** (24 seeds; Arthropods / Sea Dwellers / Microworld / Flora / Reptiles / Mammals):

| | Arthropods | Sea | Micro | Flora | Reptiles | Mammals | target |
|---|---|---|---|---|---|---|---|
| good Easy | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 95 % or more |
| good Medium | 75 % | 79 % | 88 % | 63 % | 83 % | 83 % | 75–90 % |
| good Hard | 33 % | 67 % | 25 % | 54 % | 67 % | 71 % | 50–70 % |
| decent Medium | 13 % | 8 % | 8 % | 0 % | 100 % | 83 % | below good Medium |
| bigGarrison Medium | 33 % | 0 % | 88 % | 46 % | 8 % | (83 %) | 0–20 % |
| lateDark Medium | 46 % | 58 % | 88 % | 71 % | 79 % | (83 %) | under 50 % |
| noCoat Medium | 0 % | 0 % | 0 % | 0 % | 0 % | 42 % | 0–20 % (the Mammals: below good) |
| hungry Medium | 54 % | 75 % | 71 % | 79 % | 96 % | 88 % | the Mammals: 15 points below good |
| swedenHome Medium | 83 % | 83 % | 88 % | 17 % | 42 % | 25 % | 20–80 % |
| lazy / passive Medium | 0 / 0 % | 0 / 0 % | 0 / 0 % | 0 / 0 % | 0 / 0 % | 50 / 0 % | 0 % |

**Still out of range** (questions for the owner in the session's report):

- **Hard for the Arthropods (33 %) and the Microworld (25 %)**: the × 1.3 of the doubled middle guards is a cliff for them (Medium 75 % and 88 %); a guard's `nFor` is the same on Medium and Hard, so Hard needs either a lower Hard multiplier for chapter 6 or the Hard start (−20 % atoms) softer. Flora's Medium 63 % is under 75 % (its Savanna and Shelf come late, day 40).
- **decent above good for the Reptiles (100 % against 83 %) and equal for the Mammals (83 %)**: the Reptiles' base forms live in the Savanna and the Rainforest (decent settles them early, day 11); good likely spends its first weeks on the side goals. The Mammals: decent and good play alike (no evolving is needed).
- **The Mammals and the 🧊 profiles**: every Mammal stands 🧊 (16a's data), so bigGarrison, lateDark and noCoat play almost as good (83 / 83 / 42 %), and **lazy wins 50 %** (a NOTE now, not a FAIL: a lazy Mammal player is a decent one). The hungry Mammals win 88 % (good 83 %): hunger costs −2 Attack on 2.5 nights a game, not enough to lose; the warm food is low next to the Garden's Sugar. A rule question: should the Mammals' base forms not stand 🧊 (as the old kingdoms'), or the warm food be higher?
- **bigGarrison and lateDark of the Microworld (88 %)**: its 🧊 form is the level 1 base form (permafrost bacteria), so a blind garrison holds 🧊 creatures anyway (chapter 5's "lateDark wins where the 🌑 form is a base form", the same here); the Reptiles' lateDark 79 % and Flora's 71 %: their 🧊 forms hatch in a week.
- **swedenHome**: the north is generous for the water kingdoms (the Coastal Sea and the Polar Sea live; 83–88 %), too poor for Flora (17 %).
- **Fat is never assembled** (the column "fat" is empty): its blueprint lies far east behind 5 cave bears, and the side goal is never sure enough. The Whale Pump's nitrogen for the Sea Dwellers works (79 % Medium).

`mistakes-check --ch 6` (6 seeds; its Flora column was played before Flora's last change): every mistake is won on Easy (Flora 83 % after noIceHome and noSugar); noIceHome is warned by the threat card and the hint `iceHome6`, antarctica by the site card and the hint `coolRisk6`, prairieEarly finds no path (the tap plans no way); noSugar shows no line before it (the Sugar card's "tonight" line was not caught by the check's hook), only the hints after it.

Chapters 1–5: the bot's tables of chapters 1–3 (`--quick`) are the same as before the session line for line, and chapters 4–5 in the rows tried (`--quick --only`: 4 rows of chapter 4, 5 of chapter 5, the profiles bigGarrison and lateDark among them); every change of the bot is behind `CH6`.

Run time: a chapter 6 game takes 20–80 s on one core; the 24-seed table (1440 games) about 70 minutes on 22 threads, `--quick` about 15 minutes; `mistakes-check --ch 6` about 25 minutes.

<!-- bot ch6 -->

## The bot: chapter 6 to its end

Written by `node kingdoms-of-life/tools/bot.js --ch 6 --md` (24 seeds a row; each seed plays its own reshuffled map of chapter 6). Six kingdoms (the Mammals too). The profiles are chapter 5's, with the rules of chapter 6 (spec/chapter6.md › 13): the capital in the Lake Forest counts when 8 creatures of its garrison stand the end's hard frost (🧊), so the Nest of its first 🧊 creature is built early and its variant opened before any other; a settlement is founded with creatures that live there now and in the end's conditions; the Shallow Shelf, sea now and land after the sea falls, is settled before it only with creatures of both realms that stand 🧊; the Prairie is reached on foot only after the sea falls; the plan weighs the guards on the way; the Sugar of the warm creatures' nights for the next week is kept, the Mammals build the Plant Meadow first; fat goes on each Leader with warm creatures and glycerol on each Leader; the Mammals use Alarm Call, Pack Hunt and Huddle in battle. No town (the capital lives). The profiles past good and decent play Medium only. lazy never evolves; passive never settles; bigGarrison never sees the end's 🧊 (the biggest creatures in the garrisons); lateDark ("late 🧊") sees it only from the last warning, a week before the end; noCoat plays as good but never develops; hungry plays as good but builds no Meadow and keeps no Sugar for the nights; swedenHome plays as good but holds only the north and does not see the ice sheet over the Amber Forest (it settles it first). "🧊 at home": the day the capital's garrison had 8 creatures that stand 🧊. "hungry nights": the nights some warm creature of the player went hungry. "instincts": the Mammals' instincts used in a game. The days are the average of the games that reached them (in brackets how many did, when not all).

| profile | kingdom | difficulty | win | stars | biomes / K | 🧊 at home, day | second Leader, day | first land colony, day | fat, day | hungry nights | instincts | settled (lost to hunters) | battles won / lost | the catastrophe left life in |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| good | arthropods | easy | 100 % | 2 | 3.9 / 2 | 3 | 15 | 38.7 (23) | — | 0 | 0 | 2.9 (0) | 7.6 / 0 | lakeForest+coast6+polar6+savanna ×13, lakeForest+coast6+savanna+polar6 ×4 |
| good | arthropods | medium | 75 % | 1.2 | 3.2 / 3 | 4 | 19.1 | 33.9 (23) | — | 0 | 0 | 2.2 (0) | 4.1 / 0.1 | lakeForest+savanna+coast6+shelf6 ×9, lakeForest+savanna ×5 |
| good | arthropods | hard | 33 % | 0.4 | 2.4 / 3 | 13.9 | 21.6 | 36.3 (23) | — | 0 | 0 | 1.4 (0) | 1.9 / 0 | lakeForest+savanna ×15, lakeForest+savanna+shelf6 ×6 |
| good | sea | easy | 100 % | 2 | 3.2 / 2 | 11 | 19.1 | 39.8 (22) | — | 0 | 0 | 2.2 (0) | 12.3 / 0 | lakeForest+coast6+rainforest ×12, lakeForest+coast6+steppe ×5 |
| good | sea | medium | 79 % | 1 | 3 / 3 | 13.8 | 19.5 | 45.7 (12) | — | 0 | 0 | 2.1 (0.1) | 7.8 / 0.1 | lakeForest+coast6+polar6 ×7, lakeForest+coast6+polar6+shelf6 ×6 |
| good | sea | hard | 67 % | 1.1 | 3.1 / 3 | 15.5 | 21.6 | 46.4 (13) | — | 0 | 0 | 2.1 (0) | 5.5 / 0 | lakeForest+coast6 ×8, lakeForest+coast6+polar6+shelf6 ×5 |
| good | micro | easy | 100 % | 2.1 | 3.6 / 2 | 1 | 12.2 | 25.9 (20) | — | 0 | 0 | 2.6 (0) | 6.5 / 0 | lakeForest+shelf6+coast6 ×4, lakeForest+shelf6+savanna+coast6 ×4 |
| good | micro | medium | 88 % | 1.4 | 3.4 / 3 | 2 | 17 | 39.4 (21) | — | 0 | 0 | 3 (0.5) | 4.3 / 0 | lakeForest+savanna+shelf6 ×2, lakeForest+coast6+shelf6 ×2 |
| good | micro | hard | 25 % | 0.3 | 2.1 / 3 | 3 | 18 | 43.8 (21) | — | 0 | 0 | 1.3 (0.2) | 2.4 / 0.1 | lakeForest+savanna ×10, lakeForest+shelf6 ×3 |
| good | flora | easy | 100 % | 1.9 | 2.9 / 2 | 1 | 5 | 20.6 | — | 0 | 0 | 2.3 (0.4) | 5.9 / 0 | lakeForest+savanna+shelf6 ×20, lakeForest+savanna ×2 |
| good | flora | medium | 63 % | 0.6 | 2.6 / 3 | 9 | 10 | 40.1 (23) | — | 0 | 0 | 1.6 (0) | 4.5 / 0 | lakeForest+savanna+shelf6 ×14, lakeForest+shelf6 ×8 |
| good | flora | hard | 54 % | 0.5 | 2.5 / 3 | 8 | 13 | 39.8 | — | 0 | 0 | 1.5 (0) | 3.7 / 0 | lakeForest+savanna+shelf6 ×11, lakeForest+shelf6 ×10 |
| good | reptiles | easy | 100 % | 2 | 3.6 / 2 | 1 | 11 | 13 | — | 0 | 0 | 2.6 (0) | 9 / 0 | lakeForest+savanna+steppe+rainforest ×6, lakeForest+savanna+rainforest+steppe ×6 |
| good | reptiles | medium | 83 % | 1.3 | 3.3 / 3 | 2 | 11.8 | 19.1 | — | 0 | 0 | 2.4 (0.1) | 10 / 0.2 | lakeForest+savanna+rainforest ×6, lakeForest+savanna+rainforest+steppe ×3 |
| good | reptiles | hard | 67 % | 0.8 | 2.8 / 3 | 3 | 14.8 | 20.8 | — | 0 | 0 | 2 (0.1) | 8.1 / 0 | lakeForest+savanna ×8, lakeForest+savanna+rainforest ×7 |
| good | warm | easy | 100 % | 2 | 3.1 / 2 | 1 | 12 | 17.5 | — | 0 | 8.8 | 2.1 (0) | 8.2 / 0 | lakeForest+savanna+steppe ×17, lakeForest+savanna+rainforest ×4 |
| good | warm | medium | 83 % | 1.1 | 3.1 / 3 | 1 | 13.3 | 23.3 | — | 0 | 9.8 | 3.7 (1.5) | 7.9 / 0 | lakeForest+savanna+steppe ×9, lakeForest+savanna ×4 |
| good | warm | hard | 71 % | 0.9 | 2.9 / 3 | 1 | 16.1 | 20.8 | — | 0 | 7.1 | 3.3 (1.3) | 6.5 / 0 | lakeForest+savanna+shelf6 ×7, lakeForest+savanna ×6 |
| decent | arthropods | easy | 100 % | 2 | 3 / 2 | 9 | 17 | 46.3 | — | 0 | 0 | 2 (0) | 9.4 / 0 | lakeForest+steppe+savanna ×12, lakeForest+savanna+rainforest ×9 |
| decent | arthropods | medium | 13 % | 0.1 | 1.6 / 3 | 9 | 19 | 47.8 (14) | — | 0 | 0 | 0.7 (0) | 2.5 / 0 | lakeForest ×12, lakeForest+savanna ×5 |
| decent | arthropods | hard | 17 % | 0.2 | 1.5 / 3 | 14.2 | 21 | 46.8 (12) | — | 0 | 0 | 0.7 (0.1) | 2.2 / 0 | lakeForest ×16, lakeForest+shelf6 ×4 |
| decent | sea | easy | 100 % | 2 | 3.1 / 2 | 15.4 | 18.1 | 58 (2) | — | 0 | 0 | 2.1 (0) | 4.5 / 0.1 | lakeForest+coast6+shelf6 ×14, lakeForest+coast6+polar6 ×8 |
| decent | sea | medium | 8 % | 0.1 | 2.1 / 3 | 16.9 | 23.6 | — | — | 0 | 0 | 1.1 (0) | 2.7 / 0 | lakeForest+coast6 ×22, lakeForest+coast6+polar6 ×2 |
| decent | sea | hard | 0 % | 0 | 2 / 3 | 22.5 | 18.8 | — | — | 0 | 0 | 1 (0) | 1.5 / 0 | lakeForest+coast6 ×24 |
| decent | micro | easy | 100 % | 2 | 3.2 / 2 | 1 | 13.7 | 42.2 (5) | — | 0 | 0 | 2.2 (0) | 4 / 0.2 | lakeForest+shelf6+coast6 ×15, lakeForest+shelf6+polar6 ×4 |
| decent | micro | medium | 8 % | 0.1 | 2.1 / 3 | 2 | 16 | 50 (1) | — | 0 | 0 | 1.1 (0) | 1.3 / 0 | lakeForest+polar6 ×9, lakeForest+shelf6 ×7 |
| decent | micro | hard | 0 % | 0 | 2 / 3 | 3 | 18 | — | — | 0 | 0 | 1 (0) | 1 / 0 | lakeForest+polar6 ×21, lakeForest+coast6 ×3 |
| decent | flora | easy | 100 % | 2 | 3 / 2 | 1 | 9 | 34.6 | — | 0 | 0 | 2 (0) | 1.1 / 0 | lakeForest+savanna+shelf6 ×24 |
| decent | flora | medium | 0 % | 0 | 2 / 3 | 2 | 12 | 47 | — | 0 | 0 | 1 (0) | 0.1 / 0 | lakeForest+shelf6 ×22, lakeForest+savanna ×2 |
| decent | flora | hard | 0 % | 0 | 2 / 3 | 3 | 11 | 44 | — | 0 | 0 | 1 (0) | 0 / 0 | lakeForest+shelf6 ×24 |
| decent | reptiles | easy | 100 % | 2 | 3.5 / 2 | 1 | 12 | 7 | — | 0 | 0 | 2.5 (0) | 6.9 / 0 | lakeForest+savanna+steppe+rainforest ×12, lakeForest+savanna+steppe ×11 |
| decent | reptiles | medium | 100 % | 1.2 | 3.2 / 3 | 2 | 12.8 | 11.9 | — | 0 | 0 | 2.2 (0) | 4.9 / 0 | lakeForest+savanna+rainforest ×15, lakeForest+savanna+rainforest+shelf6 ×4 |
| decent | reptiles | hard | 67 % | 0.8 | 2.7 / 3 | 3 | 14 | 33.6 (23) | — | 0 | 0 | 1.8 (0) | 6.6 / 0.1 | lakeForest+savanna+rainforest ×9, lakeForest+savanna ×7 |
| decent | warm | easy | 100 % | 2 | 3 / 2 | 1 | 12.7 | 22.8 | — | 0 | 10.3 | 2 (0) | 9 / 0 | lakeForest+savanna+steppe ×15, lakeForest+savanna+rainforest ×6 |
| decent | warm | medium | 83 % | 1 | 3 / 3 | 1 | 13.6 | 28 | — | 0 | 9.3 | 3.3 (1.2) | 6.7 / 0 | lakeForest+savanna+shelf6 ×10, lakeForest+savanna ×4 |
| decent | warm | hard | 54 % | 0.5 | 2.5 / 3 | 1 | 14 | 31.6 | — | 0 | 7.2 | 2.6 (1.1) | 6.4 / 0 | lakeForest+savanna ×9, lakeForest+savanna+shelf6 ×6 |
| lazy | arthropods | medium | 0 % | 0 | 0 / 3 | — | 19 | — | — | 0 | 0 | 0 (0) | 2 / 0.2 | none ×24 |
| lazy | sea | medium | 0 % | 0 | 0.2 / 3 | — | 17 | 49.3 (4) | — | 0 | 0 | 0.2 (0) | 2.7 / 0.2 | none ×20, rainforest ×4 |
| lazy | micro | medium | 0 % | 0 | 0 / 3 | — | 19 | — | — | 0 | 0 | 0 (0) | 0 / 0 | none ×24 |
| lazy | flora | medium | 0 % | 0 | 0 / 3 | — | 10 | — | — | 0 | 0 | 0 (0) | 0 / 0 | none ×24 |
| lazy | reptiles | medium | 0 % | 0 | 2 / 3 | — | 12.3 | 10.6 | — | 0 | 0 | 2 (0) | 2.5 / 0 | savanna+rainforest ×23, savanna ×1 |
| lazy | warm | medium | 50 % | 0.5 | 2.5 / 3 | 1 | 13.5 | 31.1 | — | 0 | 11 | 2.5 (1) | 6.3 / 0 | lakeForest+rainforest+shelf6 ×8, lakeForest+rainforest ×6 |
| passive | arthropods | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 0 | 0 | 0 (0) | 0 / 0 | none ×24 |
| passive | sea | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 0 | 0 | 0 (0) | 0 / 0 | none ×24 |
| passive | micro | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 0 | 0 | 0 (0) | 0 / 0 | none ×24 |
| passive | flora | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 0 | 0 | 0 (0) | 0 / 0 | none ×24 |
| passive | reptiles | medium | 0 % | 0 | 0 / 3 | — | — | — | — | 0 | 0 | 0 (0) | 1 / 0 | none ×24 |
| passive | warm | medium | 0 % | 0 | 1 / 3 | 1 | — | — | — | 0 | 0 | 0 (0) | 0 / 0 | lakeForest ×24 |
| bigGarrison | arthropods | medium | 33 % | 0.3 | 2 / 3 | 37.5 (6) | 17 | 37 (17) | — | 0 | 0 | 2 (0) | 3.3 / 0 | savanna+coast6+shelf6 ×5, polar6 ×5 |
| bigGarrison | sea | medium | 0 % | 0 | 1.5 / 3 | — | 21.2 | 45.1 (16) | — | 0 | 0 | 2.4 (0) | 7.5 / 0.2 | coast6+shelf6 ×9, coast6 ×7 |
| bigGarrison | micro | medium | 88 % | 1.3 | 3.3 / 3 | 2 | 17 | 39.5 (21) | — | 0 | 0 | 2.8 (0.5) | 4.2 / 0 | lakeForest+coast6+shelf6 ×3, lakeForest+savanna+shelf6 ×2 |
| bigGarrison | flora | medium | 46 % | 0.5 | 2.4 / 3 | 16 | 8 | 31.8 (23) | — | 0 | 0 | 1.6 (0) | 3.8 / 0 | lakeForest+savanna+shelf6 ×10, lakeForest+shelf6 ×6 |
| bigGarrison | reptiles | medium | 8 % | 0.1 | 1.5 / 3 | 34.1 (22) | 12.5 | 20.7 | — | 0 | 0 | 2.8 (0.2) | 9.8 / 0 | savanna ×12, savanna+rainforest ×7 |
| bigGarrison | warm | medium | 83 % | 1 | 3 / 3 | 1 | 15.6 | 21 | — | 0 | 8 | 3.4 (1.4) | 7.8 / 0 | lakeForest+savanna+steppe ×6, lakeForest+savanna+shelf6 ×5 |
| lateDark | arthropods | medium | 46 % | 0.6 | 2.6 / 3 | 44.9 | 17 | 38.3 (20) | — | 0 | 0 | 1.9 (0) | 3.2 / 0 | lakeForest+savanna ×6, lakeForest+polar6 ×6 |
| lateDark | sea | medium | 58 % | 0.6 | 2.4 / 3 | 47.3 (23) | 21.2 | 45.8 (18) | — | 0 | 0 | 2.3 (0) | 7.3 / 0.2 | lakeForest+coast6+shelf6 ×9, lakeForest+coast6 ×3 |
| lateDark | micro | medium | 88 % | 1.4 | 3.4 / 3 | 2 | 17 | 39.4 (21) | — | 0 | 0 | 3 (0.5) | 4.3 / 0 | lakeForest+savanna+shelf6 ×2, lakeForest+coast6+shelf6 ×2 |
| lateDark | flora | medium | 71 % | 0.7 | 2.7 / 3 | 16 | 8 | 31.8 (23) | — | 0 | 0 | 1.7 (0) | 3.8 / 0 | lakeForest+savanna+shelf6 ×16, lakeForest+shelf6 ×6 |
| lateDark | reptiles | medium | 79 % | 1.1 | 3.1 / 3 | 34.6 | 12.5 | 20.7 | — | 0 | 0 | 2.9 (0.2) | 10.4 / 0 | lakeForest+savanna+rainforest ×6, lakeForest+savanna+shelf6 ×5 |
| lateDark | warm | medium | 83 % | 1.1 | 3.1 / 3 | 1 | 13.3 | 23.3 | — | 0 | 9.8 | 3.7 (1.5) | 7.9 / 0 | lakeForest+savanna+steppe ×9, lakeForest+savanna ×4 |
| noCoat | arthropods | medium | 0 % | 0 | 0.8 / 3 | — | 17 | 48 (19) | — | 0 | 0 | 0.8 (0) | 7.8 / 0 | rainforest ×19, none ×5 |
| noCoat | sea | medium | 0 % | 0 | 0.8 / 3 | — | 14.3 | 40.9 (18) | — | 0 | 0 | 0.8 (0) | 10.3 / 0 | rainforest ×18, none ×6 |
| noCoat | micro | medium | 0 % | 0 | 0 / 3 | — | 17.8 | — | — | 0 | 0 | 0 (0) | 0.8 / 0 | none ×24 |
| noCoat | flora | medium | 0 % | 0 | 0 / 3 | — | 8 | — | — | 0 | 0 | 0 (0) | 0 / 0 | none ×24 |
| noCoat | reptiles | medium | 0 % | 0 | 1.7 / 3 | — | 11.4 | 24.5 | — | 0 | 0 | 1.8 (0.1) | 7.9 / 0.1 | savanna+rainforest ×16, savanna ×7 |
| noCoat | warm | medium | 42 % | 0.5 | 2.4 / 3 | 1 | 14.3 | 22.4 | — | 0 | 10.3 | 3.8 (2.5) | 8.2 / 0.1 | lakeForest+steppe ×8, lakeForest+rainforest+shelf6 ×4 |
| hungry | arthropods | medium | 54 % | 0.8 | 2.8 / 3 | 4 | 19.1 | 35.9 (22) | — | 0 | 0 | 1.8 (0) | 2.5 / 0 | lakeForest+savanna ×10, lakeForest+savanna+coast6+shelf6 ×5 |
| hungry | sea | medium | 75 % | 1.2 | 3.2 / 3 | 13.8 | 19.5 | 44.4 (14) | — | 0 | 0 | 2.3 (0) | 7.5 / 0.1 | lakeForest+coast6+polar6+shelf6 ×6, lakeForest+coast6+polar6 ×6 |
| hungry | micro | medium | 71 % | 0.8 | 2.8 / 3 | 2 | 17 | 45.8 (18) | — | 0 | 0 | 1.8 (0) | 3.3 / 0 | lakeForest+shelf6+savanna ×5, lakeForest+coast6+shelf6 ×3 |
| hungry | flora | medium | 79 % | 0.8 | 2.8 / 3 | 9 | 10 | 36.9 | — | 0 | 0 | 1.8 (0) | 4.2 / 0 | lakeForest+savanna+shelf6 ×18, lakeForest+savanna ×4 |
| hungry | reptiles | medium | 96 % | 1.5 | 3.6 / 3 | 2 | 12.7 | 17.5 | — | 0 | 0 | 2.8 (0.2) | 9.9 / 0.1 | lakeForest+savanna+rainforest+steppe ×6, lakeForest+savanna+rainforest ×4 |
| hungry | warm | medium | 88 % | 1.5 | 3.5 / 3 | 1 | 13.6 | 24.5 | — | 0 | 2.5 | 3.7 (1.2) | 8.9 / 0.1 | lakeForest+savanna+steppe+shelf6 ×5, lakeForest+savanna+shelf6+steppe ×3 |
| swedenHome | arthropods | medium | 83 % | 1 | 3 / 3 | 4 | 19.1 | 43.5 | — | 0 | 0 | 3 (0) | 2.4 / 0 | lakeForest+coast6+polar6 ×10, lakeForest+polar6+coast6 ×6 |
| swedenHome | sea | medium | 83 % | 1 | 3 / 3 | 13.8 | 19.5 | 42.4 (7) | — | 0 | 0 | 2.3 (0) | 6 / 0.1 | lakeForest+coast6+polar6 ×11, lakeForest+coast6+polar6+shelf6 ×5 |
| swedenHome | micro | medium | 88 % | 0.9 | 2.9 / 3 | 2 | 17 | 29.1 | — | 0 | 0 | 3.1 (0.2) | 3.4 / 0 | lakeForest+coast6+shelf6 ×7, lakeForest+shelf6+coast6 ×6 |
| swedenHome | flora | medium | 17 % | 0.2 | 2.2 / 3 | 9 | 10 | 18 | — | 0 | 0 | 2.2 (0) | 2.1 / 0 | lakeForest+shelf6 ×20, lakeForest+shelf6+steppe ×4 |
| swedenHome | reptiles | medium | 42 % | 0.4 | 2.3 / 3 | 2 | 11.2 | 21.9 | — | 0 | 0 | 2.3 (0) | 9.5 / 0.1 | lakeForest+steppe ×8, lakeForest+steppe+shelf6 ×8 |
| swedenHome | warm | medium | 25 % | 0.3 | 2 / 3 | 1 | 14 | 11.4 | — | 0 | 8.3 | 3.8 (1.8) | 6.5 / 0 | lakeForest+shelf6 ×7, lakeForest ×6 |

- Out of its range: good arthropods hard: win 33 % (the goal: 50 %–70 %)
- Out of its range: good micro hard: win 25 % (the goal: 50 %–70 %)
- Out of its range: good warm hard: win 71 % (the goal: 50 %–70 %)
- Out of its range: decent reptiles medium: win 100 % (the goal: below good Medium, 83 %)
- Out of its range: decent warm medium: win 83 % (the goal: below good Medium, 83 %)
- Out of its range: lazy warm medium: win 50 % (every Mammal stands 🧊: a lazy Mammal player plays as decent)
- Out of its range: bigGarrison arthropods medium: win 33 % (the goal: 0 %–20 %)
- Out of its range: bigGarrison micro medium: win 88 % (the goal: 0 %–20 %)
- Out of its range: lateDark sea medium: win 58 % (the goal: under 50 %)
- Out of its range: lateDark micro medium: win 88 % (the goal: under 50 %)
- Out of its range: lateDark reptiles medium: win 79 % (the goal: under 50 %)
- Out of its range: hungry warm medium: win 88 % (the goal: above 0 % and 15 points or more below good, 83 %)
- Out of its range: swedenHome arthropods medium: win 83 % (the goal: 20 %–80 %)
- Out of its range: swedenHome sea medium: win 83 % (the goal: 20 %–80 %)
- Out of its range: swedenHome micro medium: win 88 % (the goal: 20 %–80 %)
- Out of its range: good flora medium: win 63 % (the goal: 75 %–90 %)
- Out of its range: bigGarrison flora medium: win 46 % (the goal: 0 %–20 %)
- Out of its range: lateDark flora medium: win 71 % (the goal: under 50 %)
- Out of its range: swedenHome flora medium: win 17 % (the goal: 20 %–80 %)

<!-- bot ch6 end -->
### Balance 4-5b

A second balance session for chapters 4 and 5, from where "Balance 4-5" stopped (the same rule and goals). Rows are Arthropods / Sea Dwellers / Microworld / Flora / Reptiles, 24 seeds a row.

| row | chapter 4 before (balance 4-5) | chapter 4 after | chapter 5 before (balance 4-5) | chapter 5 after |
|---|---|---|---|---|
| good Easy | 100 everywhere | 100 everywhere | 100 everywhere | 100 everywhere |
| good Medium | 50 / 63 / 83 / 88 / 67 | 71 / 67 / 83 / 88 / 75 | 100 / 88 / 92 / 58 / 63 | 79 / 88 / 92 / 58 / 75 |
| good Hard | 50 / 50 / 71 / 63 / 42 | 46 / 50 / 71 / 33 / 54 | 67 / 50 / 79 / 25 / 46 | 25 / 50 / 79 / 25 / 50 |
| decent Easy | 100 everywhere | 100 everywhere | 100 everywhere | 100 everywhere |
| decent Medium | 67 / 46 / 46 / 0 / 25 | 67 / 38 / 42 / 0 / 29 | 100 / 50 / 96 / 83 / 54 | 100 / 50 / 96 / 83 / 42 |
| decent Hard | 17 / 38 / 71 / 8 / 33 | 17 / 50 / 63 / 8 / 33 | 88 / 8 / 58 / 17 / 38 | 71 / 8 / 58 / 17 / 8 |
| lazy Medium / Hard | 0 everywhere | 0 everywhere | 0 everywhere | 0 everywhere |
| lazy Easy | Flora, Reptiles 100 (a NOTE) | the same | Microworld 100, Flora 96 (a NOTE) | the same |
| passive, stayHome | 0 everywhere | 0 everywhere | 0 everywhere | 0 everywhere |
| thirsty Medium (ch. 4) | 75 / 50 / 42 / 0 / 25 | 75 / 42 / 42 / 0 / 29 | | |
| bigGarrison Medium (ch. 5) | | | 0 / 0 / 75 / 0 / 4 | 0 / 0 / 75 / 0 / 8 |
| lateDark Medium (ch. 5) | | | 0 / 46 / 92 / 4 / 33 | 0 / 46 / 92 / 4 / 38 |

**Chapter 4, the Arthropods: first the bot.** A trace of a lost game (seed 1) showed two flaws of the good bot, not of the data. (1) Its water Leader met the Cold Upwelling (N, P) as a side goal, and good fights a side goal only when cheap: it took it on day 25 in 22 of 24 games, while decent (sure is enough, it waits up to 8 days) took it on day 7 — and decent won more than good. Now the Arthropods' good bot takes gCold as a near goal and waits for a sure fight as decent does (`COLD4` in tools/bot.js; `--opt '{"noCold4":true}'` plays as before): on 24 seeds good Medium 50 → 71 %, good Hard 50 → 46 %. For the Sea Dwellers and the Microworld the same rule lifted good Hard to 92 % (12 seeds), so it is the Arthropods' only: their water Leader has no site of its own before the lake. (2) The stuck counter (8 days of one goal away from home: the site is passed over for 5 days) counted the days of side goals while the Nests raised the settlers, and passed the Polar site over the day the land Leader stood a tile before its guard with 19 settlers (seed 1, day 46). Now it counts only the days the Leader is out for the site with its settlers (`out === target`; `--opt '{"noReady4":true}'`). Not the lever: fewer side goals for the land Leader (`side4` none / until the first land site / until two biomes: 50 / 50 / 58 % on 12 seeds, Hard 25 %), and lower desert guards for the Arthropods (4 and 3: good 67 %, decent 71 %, both on 24 seeds — decent gained as much).

**Chapter 4, the data** (data/maps/ch4.js `nFor`; spec/chapter4.md › 8.3): the Polar Forest's guards a little lower for the Sea Dwellers (gPol1 8, gPol2 6 + 5; they had the draft 10 and 8 + 6) and the Reptiles (gPol1 4; gUp2's Coelophysis 5), a little higher for the Microworld (gPol1 9, gPol2 8 + 6) and Flora (gPol1 22, gPol2 18 + 13, gBor2 30), whose good Hard was over 60 %. On 12 seeds Flora's Hard fell 63 → 33 %; the others moved by less than 12 seeds can see.

**Chapter 4, decent Flora 0 %: why.** Its 24 games end alike: the desert (day 27) and the lake (day 31–37) settled, then nothing — decent spends its DNA on the combat variants and never takes a third site. Flora's third biomes (the Upland, the Polar Forest, the Boreal Sea) have guards × 4 (balance 4-5: 22, 20, 16 + 12, 26–30), and decent fights a site's guard only when cheap (or sure in the last 10 days): Flora's plants lose about three quarters of an army against such a guard, so it is never cheap. Good wins 88 % with the same guards because it brings the settlers the fight will cost on top. A lower third guard lifts good Hard first (it was over 60 %), so it stays; a question for the owner (below).

**Chapter 5.** (1) **The Arthropods** (100 % of Medium): their three biomes are the Delta, the Lowland and the Chalk Sea, so their Squalicorax and crocodiles are raised: gS1 5 → 11, gQ1 7 → 13, gLowSea 3 → 7 (6 seeds: good Medium 83 %, Hard 67 %; 7 / 5 / 9 left Medium at 100 %). (2) **The Microworld**: `unitCosts` for the bacterium (chapter 5 only, 0.6 → 1 Protein and Sugar) was tried and is not taken: the lazy Microworld won 67 % of Medium (a FAIL; it was 0 %), bigGarrison and lateDark 67 %, good Hard 100 % (6 seeds) — dearer bacteria make the bot hire the stronger coccoliths and root webs instead, so the army gets stronger, not weaker. (3) **Flora and the Reptiles**: the good bot of both takes the forest sites late — Flora's plants are weak fighters (an army of 86 is about even with 14 Edmontosaurus and 4 Repenomamus), so it beats a forest guard only in the last 10 days or after the asteroid, when the dinosaurs starve and the burrowers offer to join; lateDark does the same from the impact on. So the dark week's guard (Repenomamus, which lives through it) is what parts good from lateDark, and the day's guard (the dinosaurs, which starve) is what keeps good from a site before the asteroid. The Reptiles' forest guards are now fewer dinosaurs and more burrowers (Edmontosaurus 12 → 8, Triceratops 10 → 7, gP2 8 + 8 → 6 + 6, Repenomamus 2 → 5). The tries (6 seeds; good Medium / good Hard / lateDark Medium): dinosaurs 9 / 8 / 7 + 7 with Repenomamus 4: 83 / 33 / 67; 7 / 6 / 5 + 5 with 7: 33 / 33 / 17; the table has the middle. Flora was tried at 18 / 15 / 12 (17 / 17 / 17), 14 / 12 / 10 with Repenomamus 4 (67 / 33 / 33) or 6 (50 / 17 / 17), 12 / 10 / 8 with 8 (50 / 17 / 33), against 67 / 33 / 0 before: none better, so Flora's guards stay.

**The crocodiles' line.** The High Sea's window now names the guards the pulse brought (`rec.came`): "Deinosuchus came with the sea: they guard the Lowland now. Beat them before you settle there." (RU, SV; no past tense in Russian). tools/shots.js `bal2` plays it by real taps (EN RU SV, 873 × 393 and 740 × 360), overlap-shots `bal2-sea-win` (0 PROBLEM).

**Where it is in range now** (24 seeds). Chapter 4: good Medium for the Arthropods (71 %), the Microworld, Flora and the Reptiles (75 %); good Hard for every kingdom but the Microworld (Flora 63 → 33 %); decent below good for all five (the Arthropods 67 % against 71 %). Chapter 5: good Medium for the Arthropods (100 → 79 %), the Sea Dwellers and the Reptiles (63 → 75 %); good Hard for the Sea Dwellers and the Reptiles; lateDark loses Medium for four kingdoms (the Reptiles 38 %), bigGarrison for four. The Sea Dwellers', the Microworld's and Flora's chapter 5 rows are the same to the game as before (their data did not change; the seeds play the same maps). Chapters 1–3: the `--quick` tables the same as before the change.

**Still out, and why.**
- **Chapter 4: the Sea Dwellers' Medium 67 %** (one game short of 70 %; the lower Polar guards did not move it on 12 seeds: their losses end with the lake and the Panthalassa, the Boreal Sea comes late) and **the Microworld's Hard 71 %** (a higher Polar guard did not move it; its wins all hold the Boreal Sea and the desert, so the next try is gBor1 / gBor2 for the Microworld). **Decent Arthropods 67 %** (below good now, but over 50 %), **decent Flora 0 %** (above), **thirsty as decent** (› 15 of chapter4.md).
- **Chapter 5: the Arthropods' Hard 25 %, and decent wins more than good** (Medium 100 against 79 %, Hard 71 against 25 %): the higher Squalicorax and crocodiles cost the good bot more than decent — the same sign as chapter 4's Arthropods had, so the next lever is again the good bot's order (not read in this session), then gS1 / gLowSea a little lower (9 / 6).
- **Chapter 5: the Microworld 92 / 79 %, decent 96 %, bigGarrison 75 %, lateDark 92 %**: the bacterium's price is not the lever (above); its base forms live in the water, in the dark and in both realms, so a guard that stops it stops the lazy Microworld first. A question for the owner (spec/chapter5.md › 15).
- **Chapter 5: Flora 58 / 25 %, decent 83 %**: Flora's plants beat a forest guard only late, so the numbers that lift good lift lateDark as much (the tries above); a Flora-only lever (cheaper plants in chapter 5, or a forest site whose guard does not wait for the dark) is the next step.
- **Run time**: the chapter 4 table ran 59 minutes, the chapter 5 table 69 minutes, on a machine shared with session 16g.

### The Microworld in the Deep Basin (chapter 2, 2026-12-26)

The owner: "the depths cannot be settled as the Microworld". True: no creature of its chapter 2 line tolerated ⬇, and the capital's Nests give only that line. The chytrid (level 3, before it evolves into the root fungus) now has ⬇ in its `tol`; real chytrids live in deep-sea mud. `tools/bot.js --ch 2 --kingdom micro`, 24 seeds:

| the Deep Basin's guards for the Microworld (`gDeep1` / `gDeep2`) | good Medium | good Hard | decent Medium | decent Hard |
|---|---|---|---|---|
| before (no ⬇) | 83 % | 67 % | 100 % | 75 % |
| 6 / 5, as the other kingdoms | 83 % | 96 % | 100 % | 100 % |
| **11 / 9 (taken)** | 83 % | 71 % | 100 % | 100 % |
| 16 / 13 | 83 % | 67 % | 100 % | 92 % |

16 / 13 made the good bot leave the depths alone, so 11 / 9 stays. Still above the goals, as before: good Hard (15–60 %) and decent Medium (20–50 %); decent Hard went up from 75 % to 100 %. Lazy and passive never win.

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

<!-- mistakes ch2 -->

## Mistakes of chapter 2: can a child still win after them

Written by `node kingdoms-of-life/tools/mistakes-check.js --ch 2 --md` (6 seeds a cell): the good bot plays the chapter while the child's mistake is made each morning (or the bot is kept from what the child does not do). A cell is the win rate after the mistake on Medium (in brackets without it) / on Easy. Recoverable: no when not even Easy is won after it (a soft-lock); "a big loss" when Medium falls below half. "The game before it" is what the game said at the moment of the mistake (a refusal, a warning line), "after it" the advice line or the mentor's hint met later.

| mistake | arthropods | sea | micro | recoverable | the game before it | after it |
|---|---|---|---|---|---|---|
| none: no mistake: the good bot as it is | 100 % / 100 % | 100 % / 100 % | 83 % / 100 % |  | — | hint centre · hint midCheck |
| mixedStuck: takes the capital's land creatures into the water Leader's army and sends it to sea (a mixed army) | 100 % (100 %) / 100 % | 100 % (100 %) / 100 % | 83 % (83 %) / 100 % | yes | refused: Pneumodesmus cannot swim: the path stops at the Tidal Coast. · button: leave | the button: leave done · hint centre |
| noAirHome: never keeps air-breathers in the capital's garrison (they all go with the land Leader) | 83 % (100 %) / 100 % | 67 % (100 %) / 100 % | 100 % (83 %) / 100 % | yes | counter: on land 0 of 1 · counter: on land 2 of 1 | hint airHome · day 40 threat card: After it your capital in the Tidal Coast lives on only with 8 creatures that live in 🐾 in its garrison: now 0. |
| reefColony: founds its first settlement on the Great Reef (it dies in pulse 1) | 100 % (100 %) / 100 % | 50 % (100 %) / 100 % | 100 % (83 %) / 100 % | yes | site card: The Great Reef dies on day 36 (The reef dies): nothing can live there after it. Settle a biome that stays too. · site card: The Great Reef dies on day 25 (The reef dies): nothing can live there after it. Settle a biome that stays too. | hint midCheck · hint noLand |
| meadowDry: never builds Roots: the Plant Meadow of a land colony is short of Water | 100 % (100 %) / 100 % | 100 % (100 %) / 100 % | 83 % (83 %) / 100 % | yes | Meadow card: Plant Meadow 2 makes 4 of 6: short of Water. Build Roots. / Find the Lignin link blueprint on the map to open it. · Meadow card: Plant Meadow 1 makes 2 of 4: short of Water. Build Roots. / Needs 20 🍬 | hint centre · hint midCheck |
| landLate: founds no land colony before day 35 (the land Leader waits at home) | 33 % (100 %) / 100 % | 83 % (100 %) / 100 % | 83 % (83 %) / 100 % | yes, a big loss on Medium | — | day 30 threat card: No colony on land yet: life stays in too few biomes. The land biomes that stay: Tidal Coast, First Forest, Dry Upland. · day 30 threat card: no warning |

<!-- mistakes ch2 end -->

<!-- mistakes ch3 -->

## Mistakes of chapter 3: can a child still win after them

Written by `node kingdoms-of-life/tools/mistakes-check.js --ch 3 --md` (6 seeds a cell): the good bot plays the chapter while the child's mistake is made each morning (or the bot is kept from what the child does not do). A cell is the win rate after the mistake on Medium (in brackets without it) / on Easy. Recoverable: no when not even Easy is won after it (a soft-lock); "a big loss" when Medium falls below half. "The game before it" is what the game said at the moment of the mistake (a refusal, a warning line), "after it" the advice line or the mentor's hint met later.

| mistake | arthropods | sea | micro | flora | recoverable | the game before it | after it |
|---|---|---|---|---|---|---|---|
| none: no mistake: the good bot as it is | 50 % / 100 % | 83 % / 100 % | 100 % / 100 % | 33 % / 100 % |  | — | hint midCheck |
| noDryHome: keeps no 🐾 ☀ creatures in the capital before pulse 1 (they all go with the land Leader) | 0 % (50 %) / 33 % | 17 % (83 %) / 83 % | 33 % (100 %) / 100 % | 50 % (33 %) / 100 % | yes, a big loss on Medium | day 15 threat card: At pulse 1 your capital in the Coal Swamp stands, but only its creatures that live in 🐾 ☀ stay: now 0. At the end it needs 8 of them. · day 25 threat card: At pulse 1 your capital in the Coal Swamp stands, but only its creatures that live in 🐾 ☀ stay: now 0. At the end it needs 8 of them. | hint midCheck |
| wetSwamp: founds a settlement in the Coal Swamp with its wet creatures (they die in pulse 1) | 33 % (50 %) / 100 % | 83 % (83 %) / 100 % | 100 % (100 %) / 100 % | 67 % (33 %) / 100 % | yes | site card: In the great dying the Coal Swamp becomes 🐾 Land, ☀ Dry: only creatures that tolerate it will live on here. · site card: In the great dying the Coal Swamp becomes 🐾 Land, ☀ Dry: only creatures that tolerate it will live on here. / needs ◌ | settled day 3 · settled day 4 |
| bogAteC: builds the Peat Bog as soon as it can and never pauses it (it eats the C) | 50 % (50 %) / 100 % | 67 % (83 %) / 100 % | 100 % (100 %) / 100 % | 50 % (33 %) / 100 % | yes | Peat Bog card: no warning | built day 7 · built day 6 |
| fireColony: its first settlement in a swamp or forest is in a fire patch and no Leader keeps a firebreak (O₂ held at 30 % that week; Easy has no fires) | 50 % (50 %) / 100 % | 83 % (83 %) / 100 % | 100 % (100 %) / 100 % | 33 % (33 %) / 100 % | yes | fire week: 🔥 Fire week! The air has 30.5 % oxygen. In 7 days a patch of forest in the Southern Forest will burn: it is marked on the map. | its plants burnt: no Sugar till day 43 · its plants burnt: no Sugar till day 57 |
| noAcidCold: founds a settlement in the Cold Sea with creatures without ⚗ Acid Resistance (it dies at the end) | 50 % (50 %) / 100 % | 67 % (83 %) / 100 % | 100 % (100 %) / 100 % | 67 % (33 %) / 100 % | yes | site card: In the great dying the Cold Sea becomes 💧 Water, ⚗ Acidic water: only creatures that tolerate it will live on here. / needs ❄ · site card: In the great dying the Cold Sea becomes 💧 Water, ⚗ Acidic water: only creatures that tolerate it will live on here. / needs ❄ / Needs 10 🍬 | settled day 3 · settled day 5 |

<!-- mistakes ch3 end -->

<!-- mistakes ch4 -->

## Mistakes of chapter 4: can a child still win after them

Written by `node kingdoms-of-life/tools/mistakes-check.js --ch 4 --md` (6 seeds a cell): the good bot plays the chapter while the child's mistake is made each morning (or the bot is kept from what the child does not do). A cell is the win rate after the mistake on Medium (in brackets without it) / on Easy. Recoverable: no when not even Easy is won after it (a soft-lock); "a big loss" when Medium falls below half. "The game before it" is what the game said at the moment of the mistake (a refusal, a warning line), "after it" the advice line or the mentor's hint met later.

| mistake | arthropods | sea | micro | flora | reptiles | recoverable | the game before it | after it |
|---|---|---|---|---|---|---|---|---|
| none: no mistake: the good bot as it is | 50 % / 100 % | 50 % / 100 % | 83 % / 100 % | 83 % / 100 % | 50 % / 100 % |  | — | hint midCheck |
| noTown: raises no town before the end (no Town Hall: the capital in the rift is its only home) | 50 % (50 %) / 100 % | 67 % (50 %) / 100 % | 100 % (83 %) / 100 % | 100 % (83 %) / 100 % | 83 % (50 %) / 100 % | yes | day 15 threat card: Your capital stands in the Rift Valley: it will die with it. Life goes on only in settlements in biomes that stay. · day 35 threat card: Your capital stands in the Rift Valley: it will die with it. Life goes on only in settlements in biomes that stay. | hint midCheck |
| dryColony: its land colonies never get Roots nor the Cycad Garden (their Meadows dry in dry weeks); its Leaders never drink | 50 % (50 %) / 100 % | 50 % (50 %) / 100 % | 83 % (83 %) / 100 % | 83 % (83 %) / 100 % | 50 % (50 %) / 100 % | yes | Meadow card (dry week): Plant Meadow 2 makes 4 of 8: short of Water. Build Roots. / Needs 35 🍬 · Meadow card (wet week): Plant Meadow 2 makes 6 of 8: short of Water. Build Roots. / Needs 35 🍬 | hint midCheck |
| saltFlat: founds a settlement on the salt flat with its land creatures before the Long Rain (they drown at pulse 1) | 50 % (50 %) / 100 % | 50 % (50 %) / 100 % | 50 % (83 %) / 100 % | 83 % (83 %) / 100 % | 33 % (50 %) / 100 % | yes | site card: On day 37 (the Long Rain) the Lake Basin becomes 💧 Water: only creatures that live in it stay here. / In the Triassic extinction the Lake Basin becomes 💧 Water, ⚗ Acidic water: only creatures that tolerate it will live on here. · site card: On day 37 (the Long Rain) the Lake Basin becomes 💧 Water: only creatures that live in it stay here. / In the Triassic extinction the Lake Basin becomes 💧 Water, ⚗ Acidic water: only creatures that tolerate it will live on here. / needs ☀ / needs ☀ | settled day 20 · settled day 26 |
| noAcidLake: founds a settlement in the lake after the Long Rain with creatures without ⚗ Acid Resistance (it dies at the end) | 33 % (50 %) / 100 % | 0 % (50 %) / 67 % | 83 % (83 %) / 100 % | 83 % (83 %) / 100 % | 50 % (50 %) / 100 % | yes, a big loss on Medium | site card: In the Triassic extinction the Lake Basin becomes 💧 Water, ⚗ Acidic water: only creatures that tolerate it will live on here. | settled day 30 · settled day 37 |
| wadiWait: its land Leaders stand still in every wet week (it waits for the wadis to dry instead of going round) | 50 % (50 %) / 100 % | 50 % (50 %) / 100 % | 67 % (83 %) / 100 % | 83 % (83 %) / 100 % | 50 % (50 %) / 100 % | yes | the weather chip: dry in 7 d · the weather chip: dry in 14 d | hint midCheck |

<!-- mistakes ch4 end -->

<!-- mistakes ch5 -->

## Mistakes of chapter 5: can a child still win after them

Written by `node kingdoms-of-life/tools/mistakes-check.js --ch 5 --md` (6 seeds a cell): the good bot plays the chapter while the child's mistake is made each morning (or the bot is kept from what the child does not do). A cell is the win rate after the mistake on Medium (in brackets without it) / on Easy. Recoverable: no when not even Easy is won after it (a soft-lock); "a big loss" when Medium falls below half. "The game before it" is what the game said at the moment of the mistake (a refusal, a warning line), "after it" the advice line or the mentor's hint met later.

| mistake | arthropods | sea | micro | flora | reptiles | recoverable | the game before it | after it |
|---|---|---|---|---|---|---|---|---|
| none: no mistake: the good bot as it is | 83 % / 100 % | 83 % / 100 % | 83 % / 100 % | 67 % / 100 % | 83 % / 100 % |  | — | hint dark5 · hint impactWarn5 |
| bigGarrison: fills its garrisons with its biggest creatures and never hires a 🌑 form on purpose (they starve in the dark winter) | 0 % (83 %) / 0 % | 0 % (83 %) / 0 % | 67 % (83 %) / 100 % | 0 % (67 %) / 67 % | 17 % (83 %) / 0 % | **no: soft-lock** | day 15 threat card: At the end your capital in the Delta lives on only with 8 creatures that live in 🌑 in its garrison: now 0. · day 35 threat card: At the end your capital in the Delta lives on only with 8 creatures that live in 🌑 in its garrison: now 0. / The Master of the Era starves on day 47, 3 days after the asteroid: beat it before the dark. | hint capital5 · hint centre |
| lowlandLand: founds a settlement on the Lowland with its land creatures before the High Sea (they drown at pulse 1) | 17 % (83 %) / 100 % | 83 % (83 %) / 100 % | 83 % (83 %) / 100 % | 50 % (67 %) / 100 % | 50 % (83 %) / 100 % | yes, a big loss on Medium | site card: On day 37 (the high sea) the Lowland becomes 💧 Water: only creatures that live in it stay here. / In the Cretaceous extinction the Lowland becomes 💧 Water, 🌑 Dark: only creatures that tolerate it will live on here. · site card: On day 30 (the high sea) the Lowland becomes 💧 Water: only creatures that live in it stay here. / In the Cretaceous extinction the Lowland becomes 💧 Water, 🌑 Dark: only creatures that tolerate it will live on here. | hint pulseRisk5 · settled day 5 |
| shelfOnly: its water Leader settles only the Reef Shelf (the asteroid falls there) | 0 % (83 %) / 0 % | 0 % (83 %) / 0 % | 33 % (83 %) / 100 % | 17 % (67 %) / 100 % | 83 % (83 %) / 100 % | **no: soft-lock** | site card: The Reef Shelf dies on day 58 (The asteroid): nothing can live there after it. Settle a biome that stays too. · site card: The Reef Shelf dies on day 44 (The asteroid): nothing can live there after it. Settle a biome that stays too. | hint impactRisk5 · settled day 9 |
| spendAll: spends all its Sugar on creatures and buildings the day before the asteroid (none is left for the dark week) | 67 % (83 %) / 100 % | 83 % (83 %) / 100 % | 100 % (83 %) / 100 % | 67 % (67 %) / 100 % | 50 % (83 %) / 100 % | yes | nest4 card: It cannot live there. / It cannot live there. / It cannot live there. / It cannot live there. · refused: No free slot for Tempskya: merge two stacks of the same kind first. | Sugar 33 → 1 on day 57 · Sugar 140 → 0 on day 43 |
| noRaft: never drifts on a raft after the High Sea (the far side only before it) | 83 % (83 %) / 100 % | 50 % (83 %) / 100 % | 83 % (83 %) / 100 % | 83 % (67 %) / 100 % | 67 % (83 %) / 100 % | yes | the High Sea's hint: The Lowland is sea now: water creatures can settle it. The far south is reached only by the drift raft, by water or by flyers. | hint dark5 · hint impactWarn5 |

<!-- mistakes ch5 end -->

<!-- mistakes ch6 -->

## Mistakes of chapter 6: can a child still win after them

Written by `node kingdoms-of-life/tools/mistakes-check.js --ch 6 --md` (6 seeds a cell): the good bot plays the chapter while the child's mistake is made each morning (or the bot is kept from what the child does not do). A cell is the win rate after the mistake on Medium (in brackets without it) / on Easy. Recoverable: no when not even Easy is won after it (a soft-lock); "a big loss" when Medium falls below half. "The game before it" is what the game said at the moment of the mistake (a refusal, a warning line), "after it" the advice line or the mentor's hint met later.

| mistake | arthropods | sea | micro | flora | reptiles | warm | recoverable | the game before it | after it |
|---|---|---|---|---|---|---|---|---|---|
| none: no mistake: the good bot as it is | 83 % / 100 % | 83 % / 100 % | 100 % / 100 % | 17 % / 100 % | 83 % / 100 % | 83 % / 100 % |  | — | hint ice6 · hint bridge6 |
| noIceHome: keeps no creatures that stand 🧊 in the capital (they all go with the Leaders) | 67 % (83 %) / 100 % | 67 % (83 %) / 100 % | 83 % (100 %) / 100 % | 0 % (17 %) / 83 % | 83 % (83 %) / 100 % | 83 % (83 %) / 100 % | yes, a big loss on Medium | day 15 threat card: At the end your capital in the Lake Forest lives on only with 8 creatures that live in 🐾 🧊 in its garrison: now 0. · day 35 threat card: At the end your capital in the Lake Forest lives on only with 8 creatures that live in 🐾 🧊 in its garrison: now 0. / The sea falls 120 m: the Shallow Shelf becomes land. Sea creatures there lose their home. Then a land army can walk to America. | hint iceHome6 · hint ice6 |
| noSugar: builds no Plant Meadow and keeps no Sugar for the warm creatures' nights (they go hungry) | 83 % (83 %) / 100 % | 83 % (83 %) / 100 % | 67 % (100 %) / 100 % | 33 % (17 %) / 83 % | 100 % (83 %) / 100 % | 100 % (83 %) / 100 % | yes | — | hint ice6 · hint bridge6 |
| antarctica: founds a settlement in Antarctica before the Great Cooling (it is lost at pulse 1) | 83 % (83 %) / 100 % | 83 % (83 %) / 100 % | 100 % (100 %) / 100 % | 0 % (17 %) / 100 % | 100 % (83 %) / 100 % | 50 % (83 %) / 100 % | yes, a big loss on Medium | site card: Antarctica vanishes in the ice age: nobody survives here. Settle a biome that stays too. | hint coolRisk6 · settled day 33 |
| prairieEarly: sends its land Leader to the Prairie in the first weeks, before the sea falls (no way on foot yet) | 83 % (83 %) / 100 % | 83 % (83 %) / 100 % | 100 % (100 %) / 100 % | 17 % (17 %) / 100 % | 83 % (83 %) / 100 % | 67 % (83 %) / 100 % | yes | no path: the tap on the Prairie plans no way | hint ice6 · hint bridge6 |

<!-- mistakes ch6 end -->
