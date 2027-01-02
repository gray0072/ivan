# Round 5: every road asks for something

Super mode, started 2027-01-01 20:40, about 10 hours. The state of the work; read it first after a break.

Goal: a good player with all upgrades cannot pass the game with one machine any more. Each road asks for a part or a shape and says so clearly; there is always something worth buying.
The owner's words: "Most roads on Medium with plain wheels and the turbo, sometimes the wing, mostly middle or low clearance and the longest base. Roads should be impossible without some special part: not enough fuel, or pull, or something else. Sometimes longer pays, sometimes shorter, sometimes only low, sometimes only high. The winch and the jumps were not needed. Half way I had all upgrades and a pile of money: more levels, growing prices, diminishing returns."
Limits: at most 4 agents and 4 processors (`tools/cpu4.sh`), tests without sound, everything in the branch `hill-courier-super`, at the end a linear push to `main`.

## Criteria

| # | Criterion | How it is checked | Good enough | Baseline | Now |
|---|---|---|---|---|---|
| 1 | One machine is not enough | `gate-check.js owner`: a stubborn driver, full upgrades, 9 tries | the best machine at most 30 % of the deliveries 4 to 30, the owner's kind at most 40 % | **100 %, 100 %** (27 of 27, nearly always at the first try) | |
| 2 | What a road needs is certain | `gate-check.js needs` | without it 0 machines arrive, with it at least 40 % of random ones | no road needs anything | |
| 3 | Every part and every direction of the shape is needed somewhere | the table below against `needs` | each part at least once, most twice; long, short, low, high, light, heavy at least twice each | 0 | |
| 4 | It stays fair and clear | `child-check.js` with the right machine; a fresh player who reads only the screen | with the right machine at most 4 tries in the median; the reason of a failure is named and the right idea comes within 3 failures on Easy | | |
| 5 | Something to buy until the end | `coins-check.js` | average player 35 to 50 % of all levels after No. 30, good one at most 75 % after No. 33 | everything bought half way | |

Guards: `run-order.sh`, flow-check, shots in three sizes, sound-check, endless-check; old saves keep working; the feel of the driving (`feel.js`) does not change.

## Why one machine was enough

Momentum. With a run-up a long turbo on plain wheels takes 7 m of ice at 40°, 80 m of mud, a step of 1 m and a gap of 16 m. So a hard question needs a standing start (the post barrier, `gate`), or a thing that speed does not help with: weight, length, height, air, energy, depth.

## What each road needs

"Needs" is hard: without it nobody arrives. It is written as `needs` in `data/tracks/` and read by `gate-check.js` and by the hints. "Pays" is soft: better or quicker with it. Before region 5 a road needs at most two things, later at most three. A part is needed for the first time right after the player got it. The roads marked "open" have several good answers: there the player's own idea counts.

| # | Needs | How the road says it | Pays |
|---|---|---|---|
| 4 Granny's hill | diesel, no small wheels | the customer names the diesel; 550 kg of bell and anvil, a barrier at the foot of 30 m at 27.5°; the cows' grid before it keeps small wheels out, they would make the petrol engine strong enough | middle-sized wheels |
| 5 The old bridge | light: 568 kg (petrol, no large tank on a long machine) | a scale of 580 kg before the bridge; the diesel that won No. 4 is too heavy | speed on the falling bridge |
| 6 Boots | tracks | 26 m of bog in the village street | light for the boards |
| 7 Under the roots | low: clearance step 0 or 1 | a beam at 1.4 m and a long root behind it, no way over | |
| 8 Swinging bridges | winch | 10 m of snail slime at 48°, no barrier: too high for any run-up; a post with a hook on top | light |
| 9 The flock | short: 2.5 m | a sheep lock, then sharp trenches and logs | a deep bed |
| 10 Race with SkyDrop | jump spring | three fences, 0.8 to 1.1 m; SkyDrop waits a little at each of them | quick, longer than the shortest |
| 11 Water for the miners | high (the two highest steps) | a salt river, 78 cm deep and 18 m wide: it comes over every lower bed, and salt water is the end of a fish. (Stones and humps do not ask for height: speed takes them) | big wheels, soft foot |
| 12 The long sand | large tank, and big wheels, tracks or the winch | 490 m, half of it sand, without a can: the small tank and the batteries of that time are empty before the end, usual wheels dig themselves in at once | light otherwise |
| 13 Up the wall | sticky wheels | two walls of 6 and 7.5 m on the only road, no mine any more | low |
| 14 Canyon jump | turbo, and fast wheels or big ones | a barrier, 34 m of road, a canyon of 17 m. (Fast wheels alone cannot be asked for: big wheels on a turbo are as quick. The wing opens only after this road. Length made no difference) | a soft landing for the cake |
| 15 Rockfall | open | the front is fast | booster, turbo |
| 16 Hot soup | studs | an ice wall in two steps of 10 m at 31°, a barrier before each (one step alone is no question for a booster; the winch finds no hold on ice) | |
| 17 Deep snow | tracks, low (the two lowest steps) | a way of 1.33 m under the glacier, the only one; a bog of 26 m under the snow | |
| 18 The frozen lake | light (at most 590 kg without the load) | two sheets of thin ice for 600 kg over deep water, no other way | light battery, short |
| 19 The bear | floats | an open river of 30 m, later one of 16 m | soft foot |
| 20 Avalanche | booster | a ski jump of mirror ice behind a barrier, no wheel pulls there; the avalanche starts behind the landing | long, turbo |
| 21 Lanterns | electric, not high | bad air in a low cave | |
| 22 The ceiling road | sticky wheels and the magnet | the ceiling is the only way | light |
| 23 Lava steps | high, big wheels | steps and stones on hot ground | |
| 24 Fireworks | electric, short | heat, a lock | quick battery |
| 25 The kettle boils | open | the lava rises | turbo, booster |
| 26 Kites | heavy | a storm that pushes light ones back, a scale "from … kg" | magnet, heavy battery, diesel |
| 27 The two-gear road | studs and tracks (spare) | ice, then bog | |
| 28 The broken cable road | wing | gaps that nobody else flies | fast |
| 29 SkyDrop falls | long, jump spring or winch | stone steps, a fallen mast | |
| 30 The lamp | the solar or the heavy battery and the spare wheels | the longest road without a can, ice and bog | wise choice |
| 31 to 33 the Moon | long and low; big wheels; high, or the spring | as today, harder edges | |

## Sessions

| Session | What | State |
|---|---|---|
| 5a | Scouting: start is the main button; clouds and rain of the storm; the engine's bottle of air on the Moon | running |
| 5b | The pieces: barrier, scale, lock, bog, bad air, fence, slick slope; energy and pull measured; hints that get direct | running |
| 5c | Eight upgrades of ten levels, growing prices, income, the workshop screen, old saves | running |
| 6a, 6b, 6c | The roads 4 to 10, 11 to 20, 21 to 33 rebuilt by the table | after 5b |
| 7… | Rounds: fresh players, the weakest place, fixed and measured | |

## Decisions, tried and rejected

- The barrier, not stronger parts: making ice more slippery or mud deeper hurts the feel of every road and the run-up still wins.
