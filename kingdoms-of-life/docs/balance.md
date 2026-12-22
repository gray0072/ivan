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
