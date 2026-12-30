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
| `sim/sim.js`, `sim/bot.js` | one run and its judge; the driver of the checks |

## The feel

As built, the usual machine with two crates (`tools/feel.js`): 0 to 5 m/s in 1.0 s, to 8 m/s in 1.7 s, top speed 12.2 m/s; 11.4 m/s on a slope of 12°, 10.3 m/s on 20°. It stops from full speed in 11 m with a nose dive of 5°. Dropped from 1.5 m the springs go in by 24 cm, bounce back by 6 cm and are calm after 0.7 s: one swing, no jelly, no brick. In the air a pedal turns the machine by 45° in half a second, up to 4.2 rad/s, and with no pedal the spin calms down; a ramp of 1.4 m at full speed gives 0.65 s of flight, the hills of region 1 up to 0.9 s. Forgiving at low speed, risky at high speed: a driver who only holds the gas wins delivery 1, tips over on the endless road after 263 m with the usual machine and after 800 m with a long low one. A run on its back ends after 0.75 s, also when it slides on its roof (after 1 s), a new one is ready in about 6 ms.

What makes it so: springs of 1.75 Hz with a damping of 0.42; the reaction of the engine lifts the nose; the pull rises within 0.14 s and eases off while the nose jumps up, the brake while it dives; the centre of mass lies 26 cm higher than the parts say (`MASS.lift`), because with the true one nothing ever tipped over. These figures were tuned by numbers and by the film strip, not yet by a person with a pedal under the finger.

## Where the shape works

No rule says "this shape is good here". What decides:

- **Steep hill:** the centre of mass against the wheelbase. Short, tall, engine behind → over backwards from about 30°. Pull at the road is torque / radius: small wheels climb, big wheels are fast.
- **Sharp tops in a row** (`crests` with a small gap, about 2.6 m long and 0.7–0.8 m high): a low belly lies on two tops and its wheels hang. One **sharp roof** of 2.8 m by 1.15 m holds just the usual shape by its belly: any one step (longer, higher, shorter, other wheels) is over it, and so is a run-up. That makes it the kindest first question about the shape (delivery 3).
- **Stone steps** (two climbs of 3 m at 40–42° with a landing of 2.2 m between): a short machine stands on its tail, a long one leans on both steps. A driver with full gas needs 4 to 6 tries with the usual length and one with a longer one (deliveries 4 and 9).
- **Soft ground:** the pressure (weight on the wheel / contact area) gives the depth, the depth gives the resistance, the area gives the grip. A wheel needs time to sink, so speed helps, most of all on sand; a spinning wheel digs.
- **Sticky wheels** pull themselves to the surface with a force per contact area: a light machine drives on the ceiling, a heavy one falls off. Sand clogs, puddles wash. They have a low gear (pull × 1.6), else nobody would get up a wall. A foot or a lip of a wall needs a radius of about 2 m; a high wall gets more (`Track`, about half of its height, up to 3.6 m), so long and short ones climb it. Their legs travel down only 0.3 of the way of others and are damped three times as much (`STICKY.droop`, `damp`), or the body swings away from the wall; while the front wheel is off, the pull eases (`noseEase`). On a wall "tipped over" is judged against the wall.
- **Bridges** break by the measured load (`limitKg`, averaged over 0.18 s). The planks of a falling one drop faster behind a heavier machine. A rope bridge swings: a fast heavy machine loads it with twice its weight.
- **Low tunnels:** the height of a machine is its clearance plus about 1 m: 1.21, 1.34, 1.49, 1.71, 1.99 m for the five steps. The springs give another 7 cm, so a machine scrapes through a little less.
- **Openings to fly over** (`air`): with a kicker of 7 m by 1 m the usual machine (12.2 m/s) flies 9 m, tracks and diesel (7 to 8 m/s) about 6.5 m, big wheels more than 10 m.
- **Rows of humps** stop low machines (`crests` 2.6 m long, 0.8 m high), **rows of steep dips** long ones (5 m long, 1.35 m deep). A fixed boulder of 0.3 m stops a low belly, from 0.34 m on also small wheels.
- **Walls:** sticky wheels climb with every shape that is not very tall (at delivery 13 the clearance steps 0 to 2 pass, 3 and 4 fall over backwards where the wall begins). The way over it takes half the time of the mine.
- **The turbo** has the highest top speed and the weakest start. It heats by the work it does (`heat` × share of the pull) and cools by the air: a long steep climb overheats it (then half the pull, `DRIVE.hotPull`, until the heat is down to 60 %), a fast road keeps it cool. It drinks the small tank empty on a long road. So its places are the roads where something chases (15) and the long jumps.

## Two ways on one road

`['fork', …]` in `sim/track.js`. There is no switch and no sign that asks: the driving chooses. Slow machines roll down into the tunnel, fast ones fly over its opening onto the block; boards carry the light and let the heavy down into the mud; at a wall sticky wheels go up, the others go back, and the old boards, which carry one crossing only, break and let them down into the mine. Every low way comes up again through a deck that is solid only from above. A new fork must have: a sign and at least 14 m of flat road before it, a kicker of 7 m before an opening, and an opening long enough for the slope (the compiler says so). Boards lie rigid until they break: as ropes they sagged, and sticky wheels tore at them.

## Small helps that are not physics

A loose **net** over the bed (`RULES.netPull`, `netDamp`, by difficulty): without it every piece flies out on the first real jump. One knock costs at most 35 % of a piece. The **cow** is a cushion, not a wall: it throws the machine back softly and leaves after 1.4 s of pushing or at the horn. `Sim` fails a run when a pedal is pressed for 3 s without 45 cm of movement, and names the cause.

## Regions 1 to 3, measured

`tools/balance.js`, 90 machines from the parts open at each delivery, the bot, Medium. "Usual" is the machine with everything in the middle, petrol and plain wheels. The last three columns are `balance.js --choice --m 24`: the same machines with every gear, every engine and every shape (length and height) in turn, so chance does not hide the choice. A number after a name is its pass share; "+n" is the lead over the second, for shapes "span" is the distance from the best to the worst.

| Delivery | Pass | Usual | What decides | Gear | Engine | Shape and wheels |
|---|---|---|---|---|---|---|
| 1 The first letter | 99 % | yes | nothing yet | - | - | all pass (short high 83) |
| 2 Melons for the fair | 97 % | yes | gentle driving: 33 % arrive with clean cargo | - | - | middle and long 100, span 17; middle wheels +13 |
| 3 The hump road | 82 % | hangs on its belly | one sharp roof for the usual shape, rows of humps against low ones | - | - | span 58: worst short high 42, middle low 75 |
| 4 Granny's hill | 74 % | yes, a full-gas driver needs a second try | stone steps against short and tall ones | - | petrol +8 | span 100: middle low, long middle 100; short high 0, middle high 8 |
| 5 The old bridge | 71 % | yes | speed | - | petrol 96, **+54** | big wheels 96, **+33**; the shape matters little (span 25) |
| 6 Boots for everybody | 77 % | yes | mud | plain and tracks 79: equal, plain faster | petrol +4 | big wheels +13; span 58 |
| 7 Under the roots | 42 % | no: flies too short | a low tunnel or a long jump | plain +8 | petrol +13 | span 83: low 83 to 92, the middle 25, high 8 |
| 8 Swinging bridges | 76 % | yes | weight | plain +4 | electric +8 | span 33: only short high is wrong |
| 9 The flock moves house | 59 % | at the edge | stone steps, a sharp roof, a deep bed | tracks +4 | all equal | span 75: long 75, short high 0 |
| 10 Race with SkyDrop | 49 % | yes, a full-gas driver not | time | plain 75, **+63** | petrol +17 | big wheels +29; span 42: high ones lose |
| 11 Water for the miners | 51 % | yes | boulders, a tunnel, water that spills | plain 42, fast 38 | equal | big wheels 83, **+38**; span 83: low 83 to 92, high 8 |
| 12 The long sand | 46 % | yes | sand | tracks +8, fast 13 | electric +4 | big wheels +33; span 42 |
| 13 Up the wall | 39 % | yes, 1.7 times slower | the wall or the mine | **sticky 71, +38** (in the sample 93, the next 46) | turbo +4 | span 25: high ones fall off |
| 14 Canyon jump | 60 % | at the edge | soft landings, or so fast that one flies over | sticky +8, tracks 71 | electric 92, +17 | long middle +8, high ones good |
| 15 Rockfall | 47 % | yes | the front is fast, the road long | fast +4, tracks 13 | **turbo 67, +17** | span 33 |

Where the choice matters less than 10 points: 1 and 2 (they teach the pedals and the cargo, not a choice), the gear at 6, 8, 9, 11 and the engine at 6, 9, 11, 12 (there the shape or the wheels decide, by 20 points or more), the shape at 5, 13 and 15 (there the engine or the gear decides). No delivery is indifferent to everything from 3 on.

Deliveries 3 to 5 and 9 ask for a shape: a beginner's hand (`tools/child-check.js`, full gas at first) with the usual machine against one with one step more length needs, in the median, 2 : 2 tries at 3 (at the worst 5 : 3; the hand jumps over the roof), 2 : 1 at 4, 4 : 1 at 9, 10 : 2 at 10, 4 : 1 at 14 and at 15 (Easy).

Means: valley 85 %, forest 61 %, canyon 49 %.

## Events

The race and the rockfall have `keep`: a rival or a front that is farther behind than this many metres closes up. So a fast machine still sees it in the mirror, and a slow one meets the plain speed. SkyDrop flies at 11.3 m/s, faster than most, and stands three times for six seconds to pick up what he lost: the lead changes up to seven times. The rockfall rumbles 1.2 s, then a few bodies fall along its front again and again (`run.rocks`). Before that single rocks fall 26 m ahead of the machine (`rockdrop`); a loose rock is slippery and falls to pieces after 1.2 s of pushing (`EVENT.crumble`), else three of them pile up before the wheels on every hill.

## Tools

All start with `bash hill-courier/tools/cpu4.sh node hill-courier/tools/…`.

- `sim-check.js [section]`: determinism, calm rest, no tunnelling, energy, every engine and gear, each surface, bridge, gadget, the forks, trenches, loose rocks, the race, the rockfall, the endless roads, the hidden parcels, legal builds, the time of a frame. After every change of `sim/` or `constants.js`.
- `feel.js [--all]`: the figures above with the ranges that count as right.
- `balance.js [--quick] [--only valley-3] [--diff hard] [--builds] [--tol 0] [--fresh]`: the table and the goals of the difficulty curve. The results are kept in the temp folder by a hash of the sim's code and of the delivery, so only what has changed is driven again.
- `film.js <delivery | '[["flat",20],["crest",4,1]]'> <out.png>`: a run as a strip of pictures without a browser; `--end` shows how it failed, `--sheet` a sheet of random machines. The quickest way to see why something fails.
- `run-order.sh`: everything.

Not used by a delivery yet, tried only on the short roads of `sim-check.js`: water, lava, snow, ice, loops, weak bridges over a pit, the avalanche.
