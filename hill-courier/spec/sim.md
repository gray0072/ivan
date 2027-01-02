# The sim as built

Read this before changing `sim/`, `constants.js`, `data/parts.js`, `data/cargo.js` or `data/tracks/`. The interfaces are in [contracts.md](contracts.md); the numbers live in the code, this page says why they are so.

| File | What |
|---|---|
| `sim/physics.js` | rigid bodies, soft contacts with friction, joints (wheel on a spring, pin, belt, drag, rope); 1/120 s steps with 4 substeps |
| `sim/collide.js` | the road as one-sided lines (`Terrain`), circles and convex polygons; the inner joints of a road never catch a shape |
| `sim/build.js` | build → geometry, weight, figures, legality, blueprint |
| `sim/track.js` | the piece language (its header lists all pieces) → road |
| `sim/surfaces.js` | grip, sinking, resistance, hold of a sticky tread |
| `sim/vehicle.js` | pedals → pull, brakes, reverse, tilt in the air; energy, heat, gadgets |
| `sim/cargo.js`, `sim/hazards.js` | the load; bridges, things, zones, events |
| `sim/barriers.js` | the post barrier (scale, lock, two buttons), beam, stumps, cattle grid, fence, bad air |
| `sim/sim.js`, `sim/bot.js` | one run and its judge; the driver of the checks |

## The feel

As built, the usual machine with two crates (`tools/feel.js`): 0 to 5 m/s in 1.0 s, to 8 m/s in 1.7 s, top speed 12.2 m/s; 11.4 m/s on a slope of 12°, 10.3 m/s on 20°. It stops from full speed in 11 m with a nose dive of 5°. Dropped from 1.5 m the springs go in by 24 cm, bounce back by 6 cm and are calm after 0.7 s: one swing, no jelly, no brick. In the air a pedal turns the machine by 45° in half a second, up to 4.2 rad/s, and with no pedal the spin calms down; a ramp of 1.4 m at full speed gives 0.65 s of flight, the hills of region 1 up to 0.9 s. Forgiving at low speed, risky at high speed: a driver who only holds the gas wins delivery 1, tips over on the endless road after 263 m with the usual machine and after 800 m with a long low one. A run on its back ends after 0.75 s, also when it slides on its roof (after 1 s), a new one is ready in about 6 ms.

What makes it so: springs of 1.75 Hz with a damping of 0.42; the reaction of the engine lifts the nose; the pull rises within 0.14 s and eases off while the nose jumps up, the brake while it dives, and the brake lets go when the tail comes up from the road (`DRIVE.tailUp`, `tailEase`): the pedal is only on or off, and before session 4b a full brake on a flat road threw every high or short machine over its nose, also when the game itself said "slow down" before a wall. Too much gas still throws a machine over its tail; the centre of mass lies 26 cm higher than the parts say (`MASS.lift`), because with the true one nothing ever tipped over. These figures were tuned by numbers and by the film strip, not yet by a person with a pedal under the finger.

## Where the shape works

No rule says "this shape is good here". What decides:

- **Steep hill:** the centre of mass against the wheelbase. Short, tall, engine behind → over backwards from about 30°. Pull at the road is torque / radius: small wheels climb, big wheels are fast.
- **Sharp tops in a row** (`crests` with a small gap, about 2.6 m long and 0.7–0.8 m high): a low belly lies on two tops and its wheels hang. One **sharp roof** of 2.8 m by 1.15 m holds just the usual shape by its belly: any one step (longer, higher, shorter, other wheels) is over it, and so is a run-up. That makes it the kindest first question about the shape (delivery 3).
- **Stone steps** (two climbs of 3 m at 40–42° with a landing of 2.2 m between): a short machine stands on its tail, a long one leans on both steps. A driver with full gas needs 4 to 6 tries with the usual length and one with a longer one (deliveries 4 and 9).
- **Soft ground:** the pressure (weight on the wheel / contact area) gives the depth, the depth gives the resistance, the area gives the grip. A wheel needs time to sink, so speed helps, most of all on sand; a spinning wheel digs.
- **Sticky wheels** pull themselves to the surface with a force per contact area: a light machine drives on the ceiling, a heavy one falls off. Sand clogs, puddles wash. They have a low gear (pull × 1.6), else nobody would get up a wall. A foot or a lip of a wall needs a radius of about 2 m; a high wall gets more (`Track`, about half of its height, up to 3.6 m), so long and short ones climb it. Their legs travel down only 0.3 of the way of others and are damped three times as much (`STICKY.droop`, `damp`), or the body swings away from the wall; while the front wheel is off, the pull eases (`noseEase`). On a ceiling (`STICKY.overhead`) the pull eases above `overheadV`: at full gas a machine stays slow enough to get round the edge instead of falling off there. On a wall "tipped over" is judged against the wall.
- **Bridges** break by the measured load (`limitKg`, averaged over 0.18 s). The planks of a falling one drop faster behind a heavier machine. A rope bridge swings: a fast heavy machine loads it with twice its weight.
- **Low tunnels:** the height of a machine is its clearance plus about 1 m: 1.21, 1.34, 1.49, 1.71, 1.99 m for the five steps. The springs give another 7 cm, so a machine scrapes through a little less.
- **Openings to fly over** (`air`): with a kicker of 7 m by 1 m the usual machine (12.2 m/s) flies 9 m, tracks and diesel (7 to 8 m/s) about 6.5 m, big wheels more than 10 m.
- **Rows of humps** stop low machines (`crests` 2.6 m long, 0.8 m high), **rows of steep dips** long ones (5 m long, 1.35 m deep). A fixed boulder of 0.3 m stops a low belly, from 0.34 m on also small wheels.
- **Walls:** sticky wheels climb with every shape that is not very tall (at delivery 13 the clearance steps 0 to 2 pass, 3 and 4 fall over backwards where the wall begins). The way over it takes half the time of the mine.
- **The turbo** has the highest top speed and the weakest start. It heats by the work it does (`heat` × share of the pull) and cools by the air: a long steep climb overheats it (then half the pull, `DRIVE.hotPull`, until the heat is down to 60 %), a fast road keeps it cool. It drinks the small tank empty on a long road. So its places are the roads where something chases (15) and the long jumps.

## The upgrades

Levels become figures in one place (`upgradeValue` in `constants.js`), the sim reads `run.up`. Without upgrades a run is the same to the last digit as before they came.

- **engine** pull, **grip** friction of every tread on every ground, **suspension** travel and damping, **energy** the store: as before, more levels, hardly more in all.
- **air:** a pedal pressed in the air turns the machine faster (68° instead of 49° in half a second), and with no pedal a spin calms down in half the time. The gas that is held since the ground gets nothing of it: a child that only holds it over a hill is not turned over sooner.
- **straps:** the net holds better and knocks and shaking do less harm. Not heat and not spilt water: there the road asks for the right machine.
- **catcher:** every coin is worth more, and coins fly to the machine from up to 4 m (`Sim.attract`), also out of the other way of a fork. Only the flying was tried first and was worth nothing: who drives along the road takes every coin on it anyway, all that is left lying is on the other way. Cans and parcels come from 0.7 m at most and not through rock: a parcel that hangs high stays the reward of the spring.
- **gadgets:** winch, magnet +25 %, the booster lasts 25 % longer, the spring jumps 25 % higher, the wing carries over 14.5 m instead of 13.5. The floats get nothing. Without a wing and with all upgrades a machine still flies 9.5 m.

`sim-check.js upgrades` measures each of them. The tools drive without upgrades unless they say so; `upgradesAt(n)` (what an average child owns before delivery n) and `upgradesFull()` are in `tools/lib.js`.

## Pieces that ask for a part or a shape

Momentum beats every natural obstacle: with a run-up a long turbo takes 7 m of ice at 40°, 80 m of mud and a gap of 16 m. So a road that *needs* something uses a piece of this table, or a hill right behind a **barrier** (`['gate', {}]`), which stops everybody. All measured with every upgrade bought, `tools/limits.js`; the pieces are described in the header of `sim/track.js`, the rules are in `sim/barriers.js`. Every barrier is soft: nothing breaks, nobody tips over, a run-up does not help.

| Piece | Who passes | Who never does | Words of the failure |
|---|---|---|---|
| `['gate', {max: kg}]` | the machine and its load weigh at most that | heavier | `tooHeavy` |
| `['gate', {min: kg}]` | … at least that | lighter | `tooLight` |
| `['gate', {len: m}]` a lock | **short**: `geometry.size` up to `len`. 2.4: length step 0, step 1 on the two smallest wheels; 2.8: steps 0 and 1, step 2 on the two smallest; 3.2: steps 0 to 2 on all but the biggest wheels, step 3 on the smallest. Big wheels make a machine longer | longer | `tooLong` |
| `['gate', {reach: m}]` two buttons | **long**: `geometry.size` from `reach`. 3: steps 3 and 4, step 2 on the biggest wheels; 3.5: step 4, step 3 on big wheels | shorter | `tooShort` |
| `['beam', h]` | **low**: 1.3 clearance 0; 1.4 steps 0 and 1; 1.6 steps 0 to 2; 1.8 steps 0 to 3 | taller, at any speed, also in a jump | `tooTall` |
| `['stumps', h, len]` | **high**: 0.4 steps 2 to 4; 0.6 steps 3 and 4; 0.8 step 4 | lower ones from a standing start; the jump spring hops over a row of up to 3 m, and over 12 m with a run-up of 50 m: put a gate before it, 8 m of stumps | `tooLow` |
| `['grid', r, len]` a cattle grid | **big wheels** (both axles): 0.4 steps 2 to 4; 0.5 steps 3 and 4; 0.6 step 4; and tracks with any wheels | smaller ones; the spring jumps over it with a run-up, not from a gate | `smallWheels` |
| `['fence', h]` up to 1.2 | the jump spring | all others | `fence` |
| `['on', 'bog']` | tracks (46 m and more) | every wheel is stuck after 5 m from a walk, 12 m at full speed: make it 15 m or longer | `bog` |
| `['zone', 'gas', len]` | the electric engine | who burns is out after 20 m (petrol), 16 m (diesel), 22 m (turbo, also with a booster) from a gate: 25 m and more; 65 m where one comes with a run-up | `noAir` |
| ice behind a gate, `['on','ice'],['flat',1.5],['climb',9,33]` | studs (18 of 18 ordinary machines); or a booster, on one slope: it burns out on the third one | everybody else | `grip` |
| mirror ice behind a gate, `['on','glaze'],['flat',1.5],['climb',8,48]`, a `['hook']` 3.5 m behind its edge | the winch; or a booster | everybody else, studs and sticky wheels too | `grip` |

Not certain, whatever the size: a tunnel (1.28 m lets 20 of 24 of the steps 0 and 1 through and also 4 of 24 of step 2; put a `beam` before it and it is certain), fields of stones, sharp tops, dips, trenches, pools, gaps from a standing start (1.2 to 2.1 m: 98 % pass), mud and sand on the flat.

### Tried with random machines

Thirty random legal machines with the part and thirty without it, all upgrades, three drivers each; the piece stands on a short flat road.

| Road | With it | Without it |
|---|---|---|
| diesel, early (petrol and diesel open): `grid 0.5`, gate, `climb 14, 20`, 600 kg | 26 of 30 | 0 |
| diesel, later: the same with `climb 14, 24`, no tracks, sticky wheels or winch | 25 of 30 | 0 |
| the same with every part open | 24 of 30 | 6: on tracks or sticky wheels. `any: [{engine: ['diesel']}, {gear: ['tracks', 'sticky']}]` is honest there |
| studs: gate, 9 m of ice at 34°, dirt behind it | 26 of 30 | 0 |
| winch: gate, 8 m of mirror ice at 48°, a hook | 30 of 30 | 0 |
| high: gate, `stumps 0.6, 8` | 30 of 30 | 0 |
| low: gate, `beam 1.4`, a tunnel of 1.5 m | 30 of 30 | 0 |

### Icy hills from a gate

Machines that get up, of 18 shapes (turbo and electric, three lengths, three wheel sizes), all upgrades; each of the others with a booster that was pressed only with a run-up. Without upgrades studs are 18 of 18 too. Since round 7 the bot knows better and presses it from a stand on the ice: then a booster gets most machines up one slope of any angle here, and three terraces still stop it (27, 30).

| Height, angle | studs | tracks | sticky | plain |
|---|---|---|---|---|
| 5 m, 25° / 30° / 36° / 40° | 18 / 18 / 18 / 18 | 15 / 6 / 2 / 1 | 7 / 6 / 4 / 4 | 0 |
| 7 m, 25° / 30° / 36° / 40° | 18 / 18 / 18 / 18 | 10 / 0 / 0 / 0 | 4 / 2 / 1 / 0 | 0 |
| 9 m, 25° / 30° / 33° / 40° | 18 / 18 / 18 / 18 | 8 / 0 / 0 / 0 | 2 / 1 / 0 / 0 | 0 |

**Use 9 m at 33 to 36°.** A 7 m hill is enough before sticky wheels are open. Studs fail only in two cases: the electric engine with the heavy battery on the biggest wheels has too little pull, and **deep snow behind the edge** stops small wheels with a heavy diesel: let the road go on as dirt, rock or stone, not as snow.

### Pull: the steepest hill from a gate

Torque makes the pull at the road, and small wheels double it: on the two smallest wheels every engine climbs nearly everything, and a heavy load alone never separates the engines. So a road for the **diesel** first asks for big wheels (`['grid', 0.5]`), then for the pull. Machines that get up with 600 kg (`bell, anvil, crate, crate`), four lengths, no upgrades > all upgrades; wheels of step 3 | step 4:

| Hill | petrol | turbo | electric | diesel |
|---|---|---|---|---|
| 7 m, 15° | 1 > 4 \| 0 > 1 | 4 > 4 \| 0 > 1 | 4 > 4 \| 0 > 4 | 4 > 4 \| 4 > 4 |
| 7 m, 20° | 0 > 1 \| 0 > 0 | 0 > 4 \| 0 > 0 | 1 > 4 \| 0 > 0 | 4 > 4 \| 4 > 4 |
| 7 m, 24° | 0 > 0 \| 0 > 0 | 0 > 4 \| 0 > 0 | 0 > 4 \| 0 > 0 | 4 > 4 \| 0 > 4 |
| 14 m, 18° | 0 > 0 \| 0 > 0 | 0 > 4 \| 0 > 0 | 0 > 4 \| 0 > 0 | 4 > 4 \| 4 > 4 |
| 14 m, 22° | 0 > 0 \| 0 > 0 | 0 > 0 \| 0 > 0 | 0 > 2 \| 0 > 0 | 4 > 4 \| 0 > 4 |
| **14 m, 24°** | 0 > 0 \| 0 > 0 | 0 > 0 \| 0 > 0 | 0 > 0 \| 0 > 0 | 4 > 4 \| 0 > 4 |
| 20 m, 20° | 0 > 0 \| 0 > 0 | 0 > 0 \| 0 > 0 | 0 > 4 \| 0 > 0 | 4 > 4 \| 0 > 4 |

- **Only the diesel, for ever:** `['grid', 0.5], ['gate', {}], ['flat', 2], ['climb', 14, 24]` with 600 kg. While only petrol is the rival (delivery 4): `climb 14, 20` is enough and kinder.
- With `['grid', 0.6]` (only the biggest wheels) 7 m at 22° does the same.
- The turbo gets too hot on a long climb and loses half of its pull after about 4 s: 14 m and higher is where it stays behind.
- On tracks (pull × 1.12, they cross the grid on small wheels too) and sticky wheels (× 2.6) these limits do not hold: from delivery 6 on say in `needs` what is meant and let `gate-check.js needs` try it.
- On any wheels, ten shapes, all upgrades: 300 kg on 14 m at 45° petrol 3, turbo 6, electric 4, diesel 7; 600 kg on 14 m at 45° petrol 1, turbo 3, electric 1, diesel 3. 900 kg does not fit on most beds (the load falls out).

### Energy

Metres on a road of hills (5.6 m up per 100 m) until nothing is left, Medium, no upgrades > all upgrades. Easy × 1.3, Hard × 0.9.

| Engine, store | usual machine, 3 crates | longest, wheels 3, 300 kg |
|---|---|---|
| petrol, small tank | 1400 > 1870 | 800 > 1010 |
| petrol, large tank | 3070 > 4150 | 1690 > 2210 |
| diesel, small tank | 1660 > 2300 | 1140 > 1570 |
| diesel, large tank | 3770 > more than 5180 | 2640 > 3590 |
| turbo, small tank | 890 > 1060 | 660 > 830 |
| turbo, large tank | 1870 > 2380 | 1320 > 1700 |
| electric, light battery | 1310 > 1780 | 750 > 1000 |
| electric, quick battery | 1440 > 1950 | 850 > 1100 |
| electric, solar battery | never empty by day | never empty by day |
| electric, heavy battery | 3850 > more than 5180 | 2300 > 3030 |

So a road that needs the large tank by its length alone would be 2.4 km long: shorten it with soft ground, a heavy load, head wind and climbs, and measure it with `gate-check.js needs`. At night or in the dark (`zone dark`) the solar battery is a light one; in the cold a battery holds 55 to 70 %.

## Two ways on one road

`['fork', …]` in `sim/track.js`. There is no switch and no sign that asks: the driving chooses. Slow machines roll down into the tunnel, fast ones fly over its opening onto the block; boards carry the light and let the heavy down into the mud; at a wall sticky wheels go up, the others go back, and the old boards, which carry one crossing only, break and let them down into the mine. Every low way comes up again through a deck that is solid only from above. A new fork must have: a sign and at least 14 m of flat road before it, a kicker of 7 m before an opening, and an opening long enough for the slope (the compiler says so). Boards lie rigid until they break: as ropes they sagged, and sticky wheels tore at them.

## Small helps that are not physics

A loose **net** over the bed (`RULES.netPull`, `netDamp`, by difficulty): without it every piece flies out on the first real jump. One knock costs at most 35 % of a piece. The **cow** is a cushion, not a wall: it throws the machine back softly and leaves after 1.4 s of pushing or at the horn. `Sim` fails a run when a pedal is pressed for 3 s without 45 cm of movement, and names the cause.

A **barrier** is a cushion too: `Barriers.stop` ends the movement within 1.6 m with the same push on the machine and its load, and holds the machine level meanwhile (`BARRIER.level`, `levelCalm`): without that a machine that kept the gas pressed climbed up on its own pull, and one that backed into a closed arm rolled over its nose. Behind a machine that has passed and rolls back down its hill the arm gives only 0.8 m (`BARRIER.giveBack`), so it stops at the post.

A **wall without sticky wheels** is not a somersault: while the nose stands up against it (`DRIVE.wallNose`) the pull ends, a hand holds the machine (`wallHold`, `wallCalm`) and for `wallRolls` seconds, or until it stands on its wheels again, it rolls back. The old boards before the wall (`once`) break under a machine that comes back, and it is in the mine. So who only holds the gas gets through too, only slower. A road builds it like this: `cow` (slows down), `planks once`, `up 7 1.4`, `wall`, with nothing flat between them, or it does not roll back far enough. The game says a word at the first touch of each wall (event `wall`). On the way back it falls some metres: until it stands again the pedals do not turn it in the air (`thrown` in `sim/vehicle.js`), it is set down on its wheels; who had learned to brake in the air was turned over its nose there every time.

## Regions 1 to 3, measured

`tools/balance.js`, 90 machines from the parts open at each delivery, the bot, Medium. "Usual" is the machine with everything in the middle, petrol and plain wheels. The last three columns are `balance.js --choice --m 24`: the same machines with every gear, every engine and every shape (length and height) in turn, so chance does not hide the choice. A number after a name is its pass share; "+n" is the lead over the second, for shapes "span" is the distance from the best to the worst.

| Delivery | Pass | Usual | What decides | Gear | Engine | Shape and wheels |
|---|---|---|---|---|---|---|
| 1 The first letter | 99 % | yes | nothing yet | - | - | all pass (short high 83) |
| 2 Melons for the fair | 97 % | yes | gentle driving: 33 % arrive with clean cargo | - | - | middle and long 100, span 17; middle wheels +13 |
| 3 The hump road | 82 % | hangs on its belly | one sharp roof for the usual shape, rows of humps against low ones | - | - | span 58: worst short high 42, middle low 75 |
| 4 Granny's hill | 73 % | yes, a full-gas driver needs a second try | stone steps against short and tall ones | - | petrol +8 | span 100: middle low, long middle 100; short high 0, middle high 8 |
| 5 The old bridge | 68 % | yes | speed: the bridge falls at 9.8 m/s (9.2 before session 4a had no drama) | - | petrol 96, **+58** | big wheels 96, **+46**; the shape matters little (span 17) |
| 6 Boots for everybody | 69 % | no: stuck at the end of the last, climbing mud; tracks, one bigger wheel or one step lower bring it home | mud | tracks +21, but plain is nearly twice as fast | petrol +13 | big wheels +21; span 50 |
| 7 Under the roots | 48 % | yes, at full gas | a low tunnel or a long jump | plain +8 | petrol +13 | span 83: low 83 to 92, the middle 25, high 8 |
| 8 Swinging bridges | 76 % | yes | weight | plain +4 | electric +8 | span 33: only short high is wrong |
| 9 The flock moves house | 59 % | at the edge | stone steps, a sharp roof, a deep bed | tracks +4 | all equal | span 75: long 75, short high 0 |
| 10 Race with SkyDrop | 50 % | yes, a full-gas driver not | time | plain 75, **+63** | petrol +13 | big wheels +25; span 42: high ones lose |
| 11 Water for the miners | 53 % | at the edge: the bot spills the water, children do not | boulders, water that spills, and an opening of 5 m over a tunnel of 1.36 m: the usual height is too tall for the tunnel and must fly; slow and tall (tracks at the usual height) do neither | plain and fast alike, tracks 13 | petrol +4 | big wheels 63, **+42**; span 75: low ones 58 to 92, high 17 to 33 |
| 12 The long sand | 52 % | no: always stuck in the same place, 100 m, 12 s after the start | one long flat sand (44 m); a run-up does not help, another wheel does | **tracks 67, +21**, fast 25 | petrol and electric +21 on diesel; winch +25 | big wheels 67, **+37**; short high 8, the other shapes 33 to 58 |
| 13 Up the wall | 38 % | yes, 1.4 times slower | the wall or the mine | **sticky 67, +38** (in the sample 93, the next 42) | turbo +4 | span 25: high ones fall off |
| 14 Canyon jump | 51 % | yes, children in 2 tries (median) | three canyons: into the first and the last one can creep down and climb out, the second has no ground and stops the slow and heavy; one step longer lands the cake at the first try | plain +4, tracks 21 | turbo +8, diesel 25 | span 42: long middle and high 67, low ones 33 to 42; small wheels 17 |
| 15 Rockfall | 51 % | yes | the front is fast, the road long | fast +4, tracks 13 | **turbo 67, +17** | span 33 |

Where the choice matters less than 10 points: 1 and 2 (they teach the pedals and the cargo, not a choice), the gear at 8, 9, 11, 14 (only tracks lose there) and the engine at 9, 11, 12, 14 (there the shape or the wheels decide, by 20 points or more), the shape at 5, 12, 13 and 15 (there the engine or the gear decides). No delivery is indifferent to everything from 3 on.

Deliveries 3 to 5 and 9 ask for a shape: a beginner's hand (`tools/child-check.js`, full gas at first) with the usual machine against one with one step more length needs, in the median, 2 : 2 tries at 3 (at the worst 5 : 3; the hand jumps over the roof), 2 : 1 at 4, 4 : 1 at 9, 10 : 2 at 10, 4 : 1 at 15 (Easy).

Children who carry over what they learned (`child-check.js 12 --diff medium --max 6`, all roads in turn, the usual machine): median 1 try at 11, 2 at 14, 1 at 13 and 15, nobody gives up; 6 and 12 ask for another machine and nobody passes them with the usual one. At 12 one bigger wheel, tracks or a light electric machine need 1 to 2 tries. Measure a road like this as well (or with `--know`), not only with fresh children: 11 and 14 looked good with fresh ones and stopped half of the others.

**No machine for everything:** a long diesel on tracks (length 3, big tank) fails 5 and 8 (the bridge), 10 and 15 (time), 11 (tunnel) and 14 (the deep canyon has no ground, `gap` 4.4 m). It still passes 3, 4, 6, 7, 9, 12 and 13 at the first or second try, but slowly, without the star for time. The low and long one (length 4, clearance 1, big wheels) fails 14 as well.

Means: valley 84 %, forest 60 %, canyon 49 %. The usual machine fails 6, 11 and 12 of the deliveries 6 to 15 (the goal is three, so none to spare). Narrow: 6 passes one machine of the 90 more than 5, 11 three more than 10; after a change of one of these four measure its neighbour too.

## Region 4, Snow Pass

Everything is cold there (`cold: 0.7` over the whole road): batteries give 55 to 70 % of their pull and store. The cleared road is dirt, white is deep snow, blue is ice (`mu` 0.11: tracks hold twice as well, studs nearly seven times, sticky wheels not at all).

| Delivery | Pass | Usual | What decides | Best parts | What the player learns |
|---|---|---|---|---|---|
| 16 Hot soup | 53 % | yes | an icy hill of 4.5 m right behind three humps that eat the run-up | studs 93, tracks 74, plain 33 | ice needs speed from before it, or studs |
| 17 Deep snow | 42 % | yes | snow like mud, only longer, with drifts; a way under it of 1.46 m | big wheels 67, small 20; like for like tracks | the pressure, once more |
| 18 The frozen lake | 54 % | yes | ice for 600 and 480 kg over water; stone steps of 40° after it, then humps that grow, behind a sign | long machines, plain wheels 74; heavy battery 65 (it breaks in and wades) | light over the ice, or tall and without a petrol engine through the water |
| 19 The bear sleeps | 32 % | drowns | a river under ice for 500 kg: the engine must stay dry | floats 63, next 46 (like for like) | the floats; no horn, no knocks |
| 20 Avalanche | 39 % | caught | a front of 8.4 m/s and faster downhill | turbo 79, next 50 (like for like); fast wheels 82; booster | flee, and do not lie on the humps at the end |

Mean 44 %. The **avalanche** pushes a wind before it (`EVENT.windFar`, `windPush`) and throws lumps of snow (bodies of kind `lump`), so one feels it before it bites. **Thin ice** is a bridge of planks with `ice: true`: it cracks and breaks like boards. With **floats** the wheels are the paddles and the engine stays over the water. Behind the start of 17 lies a glacier (`ledge` with `angle` and `mat`): only studs reach the parcel. Whoever tries the same hill again and again for 20 s without getting farther fails with the reason (`RULES.nowhereS`), on ice with `grip`.

## Deliveries 11 to 20 since round 5

The rows 11 to 14 and 16 to 20 of the two tables above describe the roads before round 5. Now each road asks hard ([round5.md](round5.md)); the figures are in "All deliveries since round 7".

The long turbo with the large tank passes 3 of these 10 (12, 14, 15). What the work showed:

- **Height** is asked by water, not by stones: speed takes boulders and humps. Water 78 cm deep comes over the bed of the three lower steps; only a load with `wet` in `data/cargo.js` minds.
- **Fast wheels** cannot be asked for alone: from a barrier with 34 m of run-up a turbo flies 24 m on fast wheels and 24 to 26 m on plain wheels of the largest size, 14 m on usual ones. Every other engine ends at 16 m.
- **One icy slope** is no question for a booster, three terraces are. So 16 has one, and two answers: studs or the booster. The winch finds no hold on ice, glaze and boards.
- **A turbo at a shut barrier** rests (`BARRIER.cool`), also with the gas pressed. Before, it went into the run-up overheated and a child fell short every time.
- **Nobody stops on the water:** a child lets go of the gas as in a jump, so the game says once that the wheels are the paddles.
- A sagging rope bridge at 17 m/s throws the nose up at its far end: none on a road where something chases.

## Region 5, Kettle Volcano

Night, so a solar battery gives nothing there. Rock is the road, orange is hot ground (`lava`): wheels that stand on it burn (`run.scorch`).

| Delivery | Pass | Usual | What decides | Best parts | What the player learns |
|---|---|---|---|---|---|
| 21 Lanterns for the cave | 46 % | yes | a cave of 1.5 m with humps on its floor, or a jump over it | turbo 63, booster | low, but not on its belly |
| 22 The ceiling road | 36 % | yes, by the long ways | a loop (speed) and a ceiling (sticky wheels, also at full gas) | sticky and magnet together 58, fast wheels 42 (like for like) | upside down everything falls out, unless something holds it |
| 23 Lava steps | 37 % | yes | sharp humps, on hot ground too | big wheels 45, small ones 10; sticky 0; winch | do not stop, do not hang |
| 24 Fireworks | 32 % | at the edge | heat and nothing else: a burning engine makes it worse (`RULES.heatFuel`, `heatElectric`) and one sees it (render/lava.js, the failure card) | **electric 65**, petrol 4; quick and heavy battery | an engine can be wrong for a load |
| 25 The kettle boils | 23 % | yes | lava that rises 0.78 m/s and is never more than 7.8 m below | turbo 52, booster 50, big wheels fly over the cave | up and out, no breaks |

Mean 35 %. The low way under a loop goes down as well, else the loop hangs into it (the compiler refuses such a road). Hidden parcels: on top of the ceiling (22), and up a hot slope behind the start (23), where only the fast ones get before their wheels burn.

## Region 6, Storm Summit

| Delivery | Pass | Usual | What decides | Best parts | What the player learns |
|---|---|---|---|---|---|
| 26 Kites | 28 % | at the edge | head wind of 1000 to 1250 N/m² that takes balloons and light machines | diesel, heavy battery, tracks, a deep bed; **cargo magnet 44, next 25** | here weight helps |
| 27 The two-gear road | 23 % | no: ice | steep ice, then 30 m of mud, then ice again | **studs with tracks as the spare gear 78**, one gear alone 44 (like for like) | the mailbox is a garage: with petrol, diesel or electric the change is needed, only a strong turbo gets through on one gear |
| 28 The broken cable road | 19 % | no: falls short | four gaps of 3, 9, 9.5 and 10.5 m | **wing 23, none 13** (like for like), fast wheels, big wheels, turbo | the usual machine flies 9 m, with a wing 13.5 m |
| 29 SkyDrop falls | 24 % | yes | stone steps of 38° behind a mailbox, high humps, then an avalanche downhill at 9.4 m/s | winch, booster; diesel, large tank | carry him gently, but quickly |
| 30 The lamp | 14 % | no: stuck in the snow | everything in small, 485 m, a mailbox before every danger | **solar battery 36, large tank 21, small tank 0**; diesel 23, electric 15 | one machine for everything does not exist, a wise one gets there |

Mean 22 %. Over all 30 deliveries (the goals over the whole journey leave the Moon out) no kind of shape passes more than 65 % (middle length, middle height), and every engine, energy, gear and gadget is the best somewhere. The storm is daylight: the solar battery works there. The **wing** carries only in the air (`GADGET.wing.lift` 24 N per (m/s)², at most 55 % of the weight) and calms the spin. A gap is a real pit: who falls into it has failed, so each comes after a mailbox and a long run-up. Hidden parcels: a kite over the road (26, a jump spring) and a nest on the cliff behind the start (29, sticky wheels).

## Region 7, the Moon

`gravity: 0.3, airless: true` for the region. Solar batteries work (weather `space`). What the sim does there, all of it exactly nothing at gravity 1 with air (180 drives over the roads 1 to 30 are equal to the last digit before and after):

- A jump lasts more than three times as long (0.43 s here, 1.57 s there). The pedals turn the machine slower in it by `run.lite` = √gravity, so half a flight still gives about the same turn.
- Little weight holds the nose down: full gas would put every machine on its back from a stand. The pull eases off while the front wheel is up and the rear one is not (`DRIVE.liteNose`, `liteSpin`, `liteLeast`). The driver still has to let go of the gas on a crest.
- **The brake is the way out.** A jump of three seconds with the brake held was a somersault over the nose (17 of 18 places on No. 32): who only wants to stop must not lose for it. Without air the brake turns the machine level with the road below and holds it there (`DRIVE.levelBy`, `levelCalm`, `levelAhead`), and off the gas a hand holds the tail while only the front wheels touch. The gas **held since the ground** does the same (`car.fresh` is false): a child that holds it turned over at the first hill of No. 32 again and again, 5 tries, now 2. The gas **pressed again in the air** turns the machine backwards as everywhere, for somersaults. `sim-check.js` presses the brake at every 40 m.
- No air: no drag, no wind, a wing does nothing, balloons do not pull, the turbo is not cooled by the speed. An engine that burns takes `RULES.bottle` (1.5) times as much from the tank.
- **Dust** (`MATS.dust`): as deep as sand under so little weight, because its depth is measured against its own pressure (`soft.pRef`). Thin wheels get 49 m into it, tracks on big wheels 102 m in the same time.
- **The booster flies.** It pushes with 5200 N, and here that is two to three times the weight of a machine; the grip of the wheels shrinks with the weight, so after a run-up of 12 m every engine is at 8 to 14 m/s. From a ramp of 6 m, 2 m high, with all upgrades and a perfect hand, machines without a gadget fly 20 to 40 m (sticky wheels on a turbo 59), with the spring 25 to 50 (73), with the booster 110 to 160. So No. 32 begins with a crater of 74 m. From a flat edge only the spring gets over anything; from a ramp of dust most boosters stay behind too. The bot holds the booster over a crater (`sim/bot.js`).
- **1204 parcels**: event `parcels`, an avalanche without the wind before it; the bodies are boxes.

`balance.js --only moon` (90 machines) and `--choice --m 20`:

| Delivery | Pass | Usual | What decides | Best parts | What the player learns |
|---|---|---|---|---|---|
| 31 Three short, one long | 44 % | yes | climbs of 24 m at 48° and 53° between the flights | **long low 90, long middle 70, short middle 10**; turbo 25, the others 45 to 50; the gear hardly matters | nothing is heavy here, not even the nose |
| 32 The sea of dust | 32 % | yes | 26 and 30 m of dust, a climb in it, craters of 3.4 m | **big wheels 60, small 5**; **middle low 90**, short low 30, middle high 10; winch 75, tracks 40 | the pressure, once more, and the belly |
| 33 1204 parcels | 31 % | yes | a front that starts 16 m behind, a roof of 1.55 m or a jump over it, a stone, gaps of 14 and 16 m | plain 60, fast 50, **tracks 10, sticky 0**; turbo 55, booster 55; big wheels 45, **small 0**; long high 80, the other shapes 60 to 70 | quick, and high over the stone |

(No. 32 was rebuilt in session 9c: its row is the road before that.)

Mean 36 % (the summit: 21 %; the goal of `balance.js` is 25 to 45 % for each of the three). A child's hand (`child-check.js`, Easy, 9 children) needs 1 to 2 tries with the right shape and 4, 3 and 1 with the usual one. The second climb of 31 was 28 m: a longer climb costs children more than a steeper one (10 to 16 tries, now 4), the balance table does not see it. **Tried and thrown away:** a loop on the main road (children fell out of it 33 times in 10 deliveries: slow and weightless at the top), roofs over waves (nobody fits), jumps alone (every shape passes: 85 to 99 %). Hidden parcels: 11 m over the first long flight, only for those who leave the ramp fast (31), and high over the crater, only for those who lift the nose in the flight (32).

Its endless road gets hard sooner than others (`Track.hardness(x, 340)`): 570 to 920 m, with all upgrades 3.3 km, with the electric engine and the heavy battery the check finds no end.

## All deliveries since round 7

"With" and "without" are `gate-check.js needs` (a stubborn driver, every upgrade, nine tries; without each need in turn: random and well-built machines). "Easy" and "Medium" are `child-check.js`: tries in the median (the mean) of 12 children with sensible machines that hold the needs. "Pass" and "shapes" are `balance.js --n 16`: 16 random machines that hold the needs, the upgrades of that time, one careful drive. "Par" is the time that about 60 % of the clean drives of sensible machines keep.

| Delivery | Needs | With | Without | Easy | Medium | Pass | Shapes | Par |
|---|---|---|---|---|---|---|---|---|
| 1 The first letter | nothing | - | - | 1 (1.0) | 1 (1.0) | 100 % | 11 of 11 | 29 s |
| 2 Melons for the fair | nothing | - | - | 1 (1.5) | 2 (1.7) | 94 % | 12 of 13 | 31 s |
| 3 The hump road | nothing | - | - | 1 (1.6) | 1 (1.6) | 81 % | 11 of 12 | 34 s |
| 4 Granny's hill | diesel; or small wheels and the small tank | 83 % | 0 | 1 (2.3) | 1 (2.3) | 69 % | 11 of 14 | 43 s |
| 5 The old bridge | at most 568 kg | 67 % | 0 | 1 (1.0) | 1 (1.0) | 81 % | 9 of 12 | 38 s |
| 6 Boots for everybody | tracks; or at most 510 kg | 100 % | 0 | 1 (1.0) | 1 (1.0) | 81 % | 10 of 11 | 57 s |
| 7 Under the roots | the two lowest steps | 96 % | 0 | 1 (1.0) | 1 (1.0) | 94 % | 6 of 7 | 37 s |
| 8 Swinging bridges | winch | 100 % | 0 | 2 (2.0) | 2 (2.5) | 88 % | 9 of 11 | 51 s |
| 9 The flock moves house | at most 2.5 m | 63 % | 0 | 2 (2.5) | 2 (2.6) | 44 % | 5 of 7 | 44 s |
| 10 Race with SkyDrop | jump spring | 46 % | 0 | 2 (1.8) | 2 (1.6) | 50 % | 5 of 12 | 45 s |
| 11 Water for the miners | the two highest steps | 71 % | 0 | 1 (1.0) | 1 (1.2) | 63 % | 6 of 8 | 54 s |
| 12 The long sand | large tank; big wheels, tracks or winch | 79 % | 0, 0 | 1 (3.0) | 1 (2.8) | 50 % | 8 of 12 | 88 s |
| 13 Up the wall | sticky wheels or winch | 67 % | 0 | 1 (1.8) | 1 (1.6) | 63 % | 5 of 8 | 41 s |
| 14 Canyon jump | turbo; fast or big wheels | 83 % | 0, 0 | 2 (2.1) | 2 (2.5) | 50 % | 7 of 12 | 24 s |
| 15 Rockfall | nothing (the event decides) | - | - | 1 (1.3) | 2 (2.1) | 69 % | 8 of 12 | 41 s |
| 16 Hot soup | studs or booster | 96 % | 0 | 1 (1.8) | 1 (1.6) | 75 % | 9 of 13 | 45 s |
| 17 Deep snow | the two lowest steps; tracks | 100 % | 0, 0 | 1 (1.0) | 1 (1.0) | 88 % | 6 of 8 | 53 s |
| 18 The frozen lake | at most 460 kg | 63 % | 0 | 2 (1.8) | 2 (2.2) | 50 % | 5 of 7 | 42 s |
| 19 The bear sleeps | floats | 54 % | 0 | 1 (1.2) | 1 (1.2) | 44 % | 7 of 14 | 74 s |
| 20 Avalanche | booster | 96 % | 0 | 1 (2.3) | 2 (2.3) | 63 % | 8 of 11 | 36 s |
| 21 Lanterns for the cave | electric; the three lowest steps | 88 % | 0, 0 | 1 (1.3) | 1 (1.3) | 75 % | 10 of 11 | 38 s |
| 22 The ceiling road | sticky wheels; magnet | 54 % | 0, 0 | 1 (2.4) | 1 (2.3) | 44 % | 6 of 11 | 57 s |
| 23 Lava steps | the two highest steps; big wheels or tracks | 67 % | 0, 0 | 2 (1.7) | 2 (1.6) | 50 % | 5 of 7 | 42 s |
| 24 Fireworks | electric; at most 2.5 m | 79 % | 0, 0 | 2 (2.2) | 2 (2.8) | 69 % | 4 of 5 | 49 s |
| 25 The kettle boils | nothing (the event decides) | - | - | 1 (1.3) | 1 (1.7) | 31 % | 4 of 10 | 41 s |
| 26 Kites | at least 759 kg | 58 % | 0 | 1 (1.0) | 1 (1.3) | 44 % | 4 of 9 | 76 s |
| 27 The two-gear road | studs and tracks, one of them spare | 79 % | 0 | 1 (1.0) | 1 (1.0) | 81 % | 8 of 9 | 65 s |
| 28 The broken cable road | wing or booster | 71 % | 0 | 1 (1.3) | 1 (1.3) | 56 % | 8 of 13 | 46 s |
| 29 SkyDrop falls | at least 3.1 m; spring | 67 % | 0, 0 | 1 (1.6) | 2 (1.8) | 38 % | 5 of 7 | 57 s |
| 30 The lamp | electric; heavy or solar battery; studs and tracks | 75 % | 0, 0, 0 | 1 (1.6) | 1 (1.2) | 69 % | 9 of 12 | 129 s |
| 31 Three short, one long | at least 3.1 m; the two lowest steps | 100 % | 0, 0 | 1 (1.3) | 1 (2.0) | 100 % | 3 of 3 | 66 s |
| 32 The sea of dust (a new road) | the booster | 67 % | 0 | 1 | 1 | not measured | not measured | 34 s |
| 33 1204 parcels | the two highest steps, or the spring | 63 % | 0 | 2 (3.3) | 1 (3.0) | 38 % | 4 of 8 | 54 s |

Chance: with 16 machines the pass share is right to 12 points, with 60 (`--full`) to 6. The gate figures of 5, 8 to 11, 13, 19, 21, 22, 24, 26, 27, 29 to 31 and 33 come from before the last changes of the wing and of the open arm (`BARRIER.roll`, `DRIVE.wingNose`).

## Deliveries 21 to 33 since round 5

The rows 21 to 24 and 26 to 33 of the three tables above describe the roads before round 5.

What the work showed:

- **The wing** cannot be asked for alone: whatever it flies, a booster flies too. A slide of mirror ice gives every engine the same speed at the edge (13 to 14 m/s, a booster 22), and 16 m are then too far for everybody else by half a metre to a metre and a half. Who holds the gas in the jump turned the nose up and fell short also with a wing; since round 7 a wing holds its nose by itself as long as the gas is only held (`DRIVE.wingNose`).
- **Ice and tracks:** one or two terraces of 8 m do not stop tracks with a booster and the solar battery, three do. A bog needs 30 m or more against a light machine with a booster.
- **A bog is a barrier too:** everybody leaves it at a walk. A mailbox and three terraces right behind it ask for studs without a gate (30). Leave 7 m between the bog and the mailbox: who changes the tracks with the tail still in the bog is stuck.
- **A grating or stumps of 14 m** need no gate under normal weight, 18 m on the Moon. The spring does not get over them, with one exception: 7 m of stumps are one hop on the Moon (14 of 14; `sim/bot.js` knows it).
- **A tunnel of 1.6 m** lets one high machine in six through. With a beam before it none.
- **The lighthouse hill:** 54 m from a mailbox with 40 % of the energy. The light and the quick battery never get up, the heavy one and the sun do.
- **Endless roads:** a barrier on a windy road stands 20 m behind the wind, else tall machines do not get going again; bad air in a head wind is a trap, so there is none on the summit.

## Events

The race and the rockfall have `keep`: a rival or a front that is farther behind than this many metres closes up. So a fast machine still sees it in the mirror, and a slow one meets the plain speed. SkyDrop flies at 11.3 m/s, faster than most, and stands three times for six seconds to pick up what he lost: the lead changes up to seven times. The rockfall rumbles 1.2 s, then a few bodies fall along its front again and again (`run.rocks`). Before that single rocks fall 26 m ahead of the machine (`rockdrop`); a loose rock is slippery and falls to pieces after 1.2 s of pushing (`EVENT.crumble`), else three of them pile up before the wheels on every hill.

## Endless roads

`Track.hardness(x, m)`: 1 after m metres, 2 after 2 m, then slower up to 3.4; the cans get rarer without end. So every machine meets its end: with the best one `endless-check.js` drives 2.5 to 4.2 km, the usual one 0.6 to 2 km.

## Tools

All start with `bash hill-courier/tools/cpu4.sh node hill-courier/tools/…`.

- `sim-check.js [section]`: determinism, calm rest, no tunnelling, energy, every engine and gear, each surface, bridge, gadget, the forks, trenches, loose rocks, the race, the rockfall, the snow pass, the volcano, the summit, the Moon, the endless roads, the hidden parcels, legal builds, the time of a frame. After every change of `sim/` or `constants.js`.
- `feel.js [--all]`: the figures above with the ranges that count as right.
- `balance.js [--n 16 | --full] [--only valley-3] [--diff hard] [--builds] [--par] [--fresh]`: machines that hold the needs, with the upgrades of that time: the table and the goals of the difficulty curve (what they mean since round 5 is in its header). `--par`: the time 60 % of sensible machines keep. The results are kept in the temp folder by a hash of the sim's code and of the delivery, so only what has changed is driven again.
- `limits.js [energy|pull|big|slick|shape]`: the tables of "Pieces that ask for a part or a shape"; about 10 minutes for all. After a change of `UPGRADES`, `data/parts.js` or the grip.
- `gate-check.js needs --only <id>`: does a road really ask for what its `needs` say. Besides random machines it takes `L.rivals`: well-built ones that break one need; random ones are mostly crooked and hide a leak.
- `child-check.js [--diff all] [--only <id>]`: the tries of a child's hand with three sensible machines (`L.sensible`); after four failures at one place it comes with the next machine.
- `special-check.js`: the made roads of the special delivery ([special.md](special.md)): `--make` finds them, without it they are driven anew. After every change of the sim or of a piece.
- `film.js <delivery | '[["flat",20],["crest",4,1]]'> <out.png>`: a run as a strip of pictures without a browser; `--end` shows how it failed, `--sheet` a sheet of random machines. The quickest way to see why something fails.
- `run-order.sh`: everything.

Not used by a delivery yet, tried only on the short roads of `sim-check.js`: weak bridges over a pit.
