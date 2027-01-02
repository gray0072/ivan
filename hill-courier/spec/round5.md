# Round 5: every road asks for something

Super mode, 2027-01-01 20:40 to 2027-01-02, done. What was decided and measured.

Goal: a good player with all upgrades cannot pass the game with one machine any more. Each road asks for a part or a shape and says so clearly; there is always something worth buying.
The owner's words: "Most roads on Medium with plain wheels and the turbo, sometimes the wing, mostly middle or low clearance and the longest base. Roads should be impossible without some special part: not enough fuel, or pull, or something else. Sometimes longer pays, sometimes shorter, sometimes only low, sometimes only high. The winch and the jumps were not needed. Half way I had all upgrades and a pile of money: more levels, growing prices, diminishing returns."
Limits: at most 4 agents and 4 processors (`tools/cpu4.sh`), tests without sound, everything in the branch `hill-courier-super`, at the end a linear push to `main`.

## Criteria

| # | Criterion | How it is checked | Good enough | Baseline | Now |
|---|---|---|---|---|---|
| 1 | One machine is not enough | `gate-check.js owner`: a stubborn driver, full upgrades, 9 tries | the best machine at most 30 % of the deliveries 4 to 30, the owner's kind at most 40 % | **100 %, 100 %** (27 of 27, nearly always at the first try) | **22 %, 22 %** (6 of 27: 7, 12, 14, 15, 25, 28) |
| 2 | What a road needs is certain | `gate-check.js needs` | without it 0 machines arrive, with it at least 40 % of random ones | no road needs anything | without it 0 of about 54 on every road, with it 42 to 100 % |
| 3 | Every part and every direction of the shape is needed somewhere | the table below against `needs` | each part at least once, most twice; long, short, low, high, light, heavy at least twice each | 0 | every gear, every engine but petrol, every gadget; long 29, 31; short 9, 24; low 7, 17, 21, 31; high 11, 23, 33; light 5, 6, 18; heavy only 26 (the special deliveries ask for it too) |
| 4 | It stays fair and clear | `child-check.js` with the right machine; a fresh player who reads only the screen | with the right machine at most 4 tries in the median; the reason of a failure is named and the right idea comes within 3 failures on Easy | | child-check on Easy and Medium: no median above 2; a first-time player got through 17 of 18 roads in at most 2 tries, 32 was rebuilt after that |
| 5 | Something to buy until the end | `coins-check.js` | average player 35 to 50 % of all levels after No. 30, good one at most 75 % after No. 33 | everything bought half way | average 43 % (50 % with a special delivery every day), good 68 % (73 %) |

Guards: `run-order.sh`, flow-check, shots in three sizes, sound-check, endless-check; old saves keep working; the feel of the driving (`feel.js`) does not change.

## Why one machine was enough

Momentum. With a run-up a long turbo on plain wheels takes 7 m of ice at 40°, 80 m of mud, a step of 1 m and a gap of 16 m. So a hard question needs a standing start (the post barrier, `gate`), or a thing that speed does not help with: weight, length, height, air, energy, depth.

## What each road needs

"Needs" is hard: without it nobody arrives. It is written as `needs` in `data/tracks/` and read by `gate-check.js` and by the hints. "Pays" is soft: better or quicker with it. Before region 5 a road needs at most two things, later at most three. A part is needed for the first time right after the player got it. The roads marked "open" have several good answers: there the player's own idea counts.

| # | Needs | How the road says it | Pays |
|---|---|---|---|
| 4 Granny's hill | diesel; or petrol with small wheels and the small tank (with all upgrades one small pair is enough, or at most 510 kg) | the customer names the diesel; 550 kg of bell and anvil, a barrier at the foot of 31 m at 26.8° | the right wheels for the engine |
| 5 The old bridge | light: 568 kg (petrol, no large tank on a long machine) | a scale of 580 kg before the bridge; the diesel that won No. 4 is too heavy | speed on the falling bridge |
| 6 Boots | tracks; or light: 510 kg (or, with all upgrades, the largest wheels and the winch) | a hollow with 26 m of bog, over it boards for 515 kg: the usual machine is a little too heavy for them | light for the second boards too |
| 7 Under the roots | low: clearance step 0 or 1 | a beam at 1.4 m and a long root behind it, no way over | |
| 8 Swinging bridges | winch | 10 m of snail slime at 48°, no barrier: too high for any run-up; a post with a hook on top | light |
| 9 The flock | short: 2.5 m | a sheep lock, then sharp trenches and logs | a deep bed |
| 10 Race with SkyDrop | jump spring | three fences, 0.8 to 1.1 m; SkyDrop waits a little at each of them | quick, longer than the shortest |
| 11 Water for the miners | high (the two highest steps) | a salt river, 78 cm deep and 18 m wide: it comes over every lower bed, and salt water is the end of a fish. (Stones and humps do not ask for height: speed takes them) | big wheels, soft foot |
| 12 The long sand | large tank, and big wheels (the thin fast ones only in the largest size), tracks or the winch | 490 m, half of it sand, without a can: the small tank and the batteries of that time are empty before the end, usual wheels dig themselves in at once | light otherwise |
| 13 Up the wall | sticky wheels; or the winch | two walls of 6 and 7.5 m on the only road, a post with a hook above each of them | low |
| 14 Canyon jump | turbo, and fast wheels or big ones | the road begins with it, `back: 6`: 45 m, most of it uphill, then a canyon of 15.8 m. (Fast wheels alone cannot be asked for: big wheels on a turbo are as quick. The wing opens only after this road. Length made no difference) | a soft landing for the cake |
| 15 Rockfall | open | the front is fast | booster, turbo |
| 16 Hot soup | studs; or the booster | one ice wall of 10 m at 31° behind a barrier (the winch finds no hold on ice) | |
| 17 Deep snow | tracks, low (the two lowest steps) | a beam of 1.4 m and a way of 1.33 m under the glacier, the only one; a bog of 26 m under the snow | |
| 18 The frozen lake | light: 460 kg without the load. An electric engine with the light battery (471 kg), and one thing more: shorter or smaller wheels (the usual machine is 59 kg too heavy) | two sheets of thin ice for 498 kg over deep water, no other way | wise use of a small battery in the cold |
| 19 The bear | floats | an open river of 30 m, later one of 16 m | soft foot |
| 20 Avalanche | booster | the road begins with a ski jump of mirror ice, `back: 6`; no wheel pulls there; the avalanche starts behind the landing | long, turbo |
| 21 Lanterns | electric, not high (the three lowest steps) | a beam of 1.6 m, behind it 74 m of bad air in a dark cave | quick battery |
| 22 The ceiling road | sticky wheels and the magnet | the old road below ends in 15 m of lava, the ceiling is the only way | light |
| 23 Lava steps | high, and big wheels or tracks | the hotel garden: 14 m of grating, 14 m of burned stumps. (Steps and stones are no question: speed takes them, or nobody gets over) | quick over the hot ground |
| 24 Fireworks | electric, short (at most 2.5 m) | a lock, then an oven of 112 m from a standing start: a burning engine cooks the load | quick battery |
| 25 The kettle boils | open | the lava rises and stays close: a quick machine keeps 1 m, the usual one a hand's breadth, a slow strong one burns on the long flat before the climb | turbo, booster; a soft foot for the cake |
| 26 Kites | heavy (759 kg, the load makes 780) | a scale "from 780 kg", then the storm | magnet, heavy battery, diesel |
| 27 The two-gear road | studs and tracks (spare) | three terraces of ice behind a barrier, a mailbox, 36 m of bog. (Two terraces are no question for tracks with a booster) | |
| 28 The broken cable road | wing or booster | an ice slide of 10 m and a gap of 16 m: the slide gives everybody the same speed. (Nothing asks for the wing alone: whatever the wing flies, a booster flies too) | fast |
| 29 SkyDrop falls | long (3.1 m), jump spring | a barrier with two buttons, two fences. (No winch: it does not get over a fence, and 8 asks for it) | large tank |
| 30 The lamp | electric, the solar or the heavy battery, studs and tracks (spare) | 790 m without a can: bad air, then a bog and right behind it three terraces of ice, then the lighthouse hill of 100 m | wise choice |
| 31 Three short, one long | long (3.1 m), low (the two lowest steps) | a barrier with two buttons, a beam of 1.4 m | light nose |
| 32 The sea of dust | booster | the road begins with a crater of 74 m, `back: 4`. With a third of the weight the wheels hold a third: every machine leaves the edge at 8 to 14 m/s and falls after 20 to 60 m; there is no air for a wing; the spring comes 73 m far at best. The booster pushes three times the weight and flies 100 m and more | light, wide wheels for the dust behind it |
| 33 1204 parcels | high, or the jump spring | moon plants, 7 m: step over them or hop (under so little weight the spring flies over) | quick |

## Sessions

| Session | What | State |
|---|---|---|
| 5a, 5b, 5c | The main button, the storm, the bottle of air; the pieces that ask for a part or a shape; eight upgrades of ten levels | done |
| 6a, 6b, 6c | The roads 4 to 10, 11 to 20, 21 to 33 rebuilt by the table | done |
| 7a | A first-time player on 1 to 20: the screen told the answer, too many barriers | done |
| 7b | The checks drive machines that hold the needs; second answers, fewer barriers, leaks closed, par times | done |
| 7c | The pictures of the new places, keepers, signs | done |
| 8a | Riddles before plain words, honest gauges, both figures at every limit | done |
| 8b | The special delivery of the day ([special.md](special.md)) | done |
| 9a | A first-time player on 21 to 33: the Moon repeated old questions, a gauge cut off on small phones, hints about driving that never moved on | done |
| 9b, 9c | Those points: the garage on small phones, advice about driving; the crater of 32, the lava of 25, coins after barriers | done |

## Decisions, tried and rejected

- **32 asks what only the Moon can ask** (session 9c). Before, a grid of 18 m asked for the big wheels of 23 once more. Measured on the Moon with full upgrades: a flat edge lets only the spring over (29 asks for it), a ramp of dust stops most boosters too, mirror ice stops everybody. A ramp of 6 m, 2 m high, from a standing start and a crater of 74 m is the clear cut.
- The barrier, not stronger parts: making ice more slippery or mud deeper hurts the feel of every road and the run-up still wins.
- At most half of the roads 21 to 33 use the barrier, one each (24, 26, 27, 28, 29, 31). Roads that stop a machine by themselves need none: a grating or stumps of 14 m (23), a bog right before the ice (30), a beam (31), a crater at the start (32).
- **A barrier that only stops people feels like an office** (a fresh player, round 7); one that weighs or measures is a joke. Plain ones are left only on 4, 16, 27 and 28. The natural standing start is the start of the road itself: `back: 6` in the delivery leaves 6 m behind the first mailbox, so nobody rolls back for a run-up (14, 20).
- **A second answer with another idea** on 4, 6, 13 and 16 (and 12, 27, 33 before). The usual machine still never arrives. Every part stays necessary or one of two somewhere: studs 27 and 30 (16 takes the booster too), sticky wheels 22, the winch 8, tracks 17, the diesel 4.
- **An open barrier falls shut** for who goes back from it (`BARRIER.roll`). Before, a light turbo on sticky wheels hopped back 3 m with the spring and came through the open arm at 12.7 m/s: that was the one machine that got over the ice of 16 without studs, whatever the slope.
- **The wing holds its nose** for who only goes on holding the gas (`DRIVE.wingNose`); the gas pressed again in the air turns the machine as always. Before, 1 of 16 wing machines got over the gap of 28 with the gas held, now 15 of 16. A narrower gap was no way: at 13.5 m long turbos flew over without wing and booster.
- **The cattle grid of 4 is gone.** It kept small wheels out because they make the petrol engine strong enough; now that is the second answer.
