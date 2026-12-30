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

As built, the usual machine with two crates (`tools/feel.js`): 0 to 5 m/s in 1.0 s, to 8 m/s in 1.7 s, top speed 12.2 m/s; 11.4 m/s on a slope of 12°, 10.3 m/s on 20°. It stops from full speed in 11 m with a nose dive of 5°. Dropped from 1.5 m the springs go in by 24 cm, bounce back by 6 cm and are calm after 0.7 s: one swing, no jelly, no brick. In the air a pedal turns the machine by 45° in half a second, up to 4.2 rad/s, and with no pedal the spin calms down; a ramp of 1.4 m at full speed gives 0.65 s of flight, the hills of region 1 up to 0.9 s. Forgiving at low speed, risky at high speed: a driver who only holds the gas wins delivery 1, tips over on the endless road after 263 m with the usual machine and after 800 m with a long low one. A run on its back ends after 0.75 s, a new one is ready in about 6 ms.

What makes it so: springs of 1.75 Hz with a damping of 0.42; the reaction of the engine lifts the nose; the pull rises within 0.14 s and eases off while the nose jumps up, the brake while it dives; the centre of mass lies 26 cm higher than the parts say (`MASS.lift`), because with the true one nothing ever tipped over. These figures were tuned by numbers and by the film strip, not yet by a person with a pedal under the finger.

## Where the shape works

No rule says "this shape is good here". What decides:

- **Steep hill:** the centre of mass against the wheelbase. Short, tall, engine behind → over backwards from about 30°. Pull at the road is torque / radius: small wheels climb, big wheels are fast.
- **Sharp tops in a row** (`crests` with a small gap, about 2.6 m long and 0.7–0.8 m high): a low belly lies on two tops and its wheels hang. A single sharp top does not stop anybody at speed; do not build a delivery on it.
- **Soft ground:** the pressure (weight on the wheel / contact area) gives the depth, the depth gives the resistance, the area gives the grip. A wheel needs time to sink, so speed helps, most of all on sand; a spinning wheel digs.
- **Sticky wheels** pull themselves to the surface with a force per contact area: a light machine drives on the ceiling, a heavy one falls off. Sand clogs, puddles wash. They have a low gear (pull × 1.6), else nobody would get up a wall. A foot or a lip of a wall needs a radius of about 2 m.
- **Bridges** break by the measured load (`limitKg`, averaged over 0.18 s). The planks of a falling one drop faster behind a heavier machine. A rope bridge swings: a fast heavy machine loads it with twice its weight.
- **Low tunnels:** the height of a machine is its clearance plus about 1 m: 1.21, 1.34, 1.49, 1.71, 1.99 m for the five steps. The springs give another 7 cm, so a machine scrapes through a little less.
- **Openings to fly over** (`air`): with a kicker of 7 m by 1 m the usual machine (12.2 m/s) flies 9 m, tracks and diesel (7 to 8 m/s) about 6.5 m, big wheels more than 10 m.
- **Rows of humps** stop low machines (`crests` 2.6 m long, 0.8 m high), **rows of steep dips** long ones (5 m long, 1.35 m deep). A fixed boulder of 0.3 m stops a low belly, from 0.34 m on also small wheels.
- **Walls:** sticky wheels need a light, low machine and small wheels: pull at the road is torque / radius, and a tall one falls over backwards where the wall begins.

## Two ways on one road

`['fork', …]` in `sim/track.js`. There is no switch and no sign that asks: the driving chooses. Slow machines roll down into the tunnel, fast ones fly over its opening onto the block; boards carry the light and let the heavy down into the mud; at a wall sticky wheels go up, the others go back, and the old boards, which carry one crossing only, break and let them down into the mine. Every low way comes up again through a deck that is solid only from above. A new fork must have: a sign and at least 14 m of flat road before it, a kicker of 7 m before an opening, and an opening long enough for the slope (the compiler says so). Boards lie rigid until they break: as ropes they sagged, and sticky wheels tore at them.

## Small helps that are not physics

A loose **net** over the bed (`RULES.netPull`, `netDamp`, by difficulty): without it every piece flies out on the first real jump. One knock costs at most 35 % of a piece. The **cow** is a cushion, not a wall: it throws the machine back softly and leaves after 1.4 s of pushing or at the horn. `Sim` fails a run when a pedal is pressed for 3 s without 45 cm of movement, and names the cause.

## Region 1, measured

`tools/balance.js`, 120 machines from the parts open at each delivery, the bot, Medium:

| Delivery | Pass | One step off | Clean cargo | In time | Fails by |
|---|---|---|---|---|---|
| 1 The first letter | 99 % | 100 % | 92 % | 80 % | tipping |
| 2 Melons for the fair | 92 % | 94 % | 20 % | 74 % | tipping, cargo |
| 3 The hump road | 83 % | 94 % | 66 % | 91 % | tipping, belly |
| 4 Granny's hill | 84 % | 100 % | 92 % | 80 % | over backwards |
| 5 The old bridge | 83 % | 91 % | 75 % | 68 % | the bridge, cargo |

"One step off", "clean" and "in time" are shares of the machines that passed. The usual machine passes all five. Long and high passes all of region 1 with nearly every build; the tunnels, weight limits and steep dips of the next two answer it.

## Regions 2 and 3, measured

`tools/balance.js`, 90 machines from the parts open at each delivery, the bot, Medium. "Usual" is the machine with everything in the middle, petrol and plain wheels.

| Delivery | Pass | Usual | One step off | Decides | Best parts | What the player learns |
|---|---|---|---|---|---|---|
| 6 Boots for everybody | 77 % | yes | 98 % | mud: pressure and speed; boards for 690 kg | tracks, petrol | do not stop in mud; a light machine takes the boards |
| 7 Under the roots | 42 % | no: jump | 93 % | tunnels of 1.88 m and 1.4 m, or an opening of 9.4 m to fly over | plain, petrol | one step lower, or bigger and faster wheels: the middle is wrong here |
| 8 Swinging bridges | 76 % | yes | 94 % | weight and speed on rope bridges (1250, 1250, 1200 kg), boards for 560 kg | electric with the light battery | slowly, and what does not weigh is worth much |
| 9 The flock moves house | 56 % | yes | 76 % | room and walls of the bed, logs, trenches, a row of humps | electric, tracks | a deep, long bed; ground clearance |
| 10 Race with SkyDrop | 51 % | yes | 78 % | time; two ways again, humps | plain, petrol | when it pays to be fast; he stops, you do not |
| 11 Water for the miners | 47 % | yes | 85 % | boulders, a tunnel of 1.42 m, water that spills | fast, petrol | a soft foot; wheels against boulders, height against the tunnel |
| 12 The long sand | 53 % | yes | 93 % | sand, steep dips against long machines | tracks, electric | speed before the sand, never stop in it |
| 13 Up the wall | 47 % | yes | 72 % | walls of 4 m and 5.5 m or the mine below (sand, dips, a boulder, 31 degrees) | plain, diesel, petrol; sticky goes up, low ones best | sticky wheels want a low machine; the wall is not the only way |
| 14 Canyon jump | 49 % | no: cargo | 83 % | landings of a cake; fast big wheels fly over all three canyons | electric, sticky | land softly, or be so fast that you do not land inside |
| 15 Rockfall | 38 % | no: energy | 83 % | the front, weight, energy for 400 m | quick battery, fast | carry enough energy and do not stand |

Means: valley 87 %, forest 60 %, canyon 47 %. By shape over all 15: middle and low 83 %, long and middle 80 %, long and low 72 %, long and high 65 %, short and high 30 %. Missed goals: "no shape over 75 %" for the first two, and the turbo is nowhere the best engine (26 %, 30 %, 22 % in its three deliveries: it has no pull after a stop). Region 1 lets nearly every shape pass, so the first two would have to fall under 65 % in the other ten, close to the mean of all shapes (54 %).

## Events

The race and the rockfall have `keep`: a rival or a front that is farther behind than this many metres closes up. So a fast machine still sees it in the mirror, and a slow one meets the plain speed. SkyDrop flies at 11 m/s, faster than most, and stands three times for six seconds to pick up what he lost: the lead changes up to seven times. The rockfall rumbles 1.2 s, then a few bodies fall along its front again and again (`run.rocks`). Before that single rocks fall 26 m ahead of the machine (`rockdrop`); a loose rock is slippery and falls to pieces after 1.2 s of pushing (`EVENT.crumble`), else three of them pile up before the wheels on every hill.

## Tools

All start with `bash hill-courier/tools/cpu4.sh node hill-courier/tools/…`.

- `sim-check.js [section]`: determinism, calm rest, no tunnelling, energy, every engine and gear, each surface, bridge, gadget, the forks, trenches, loose rocks, the race, the rockfall, the endless roads, the hidden parcels, legal builds, the time of a frame. After every change of `sim/` or `constants.js`.
- `feel.js [--all]`: the figures above with the ranges that count as right.
- `balance.js [--quick] [--only valley-3] [--diff hard] [--builds] [--tol 0] [--fresh]`: the table and the goals of the difficulty curve. The results are kept in the temp folder by a hash of the sim's code and of the delivery, so only what has changed is driven again.
- `film.js <delivery | '[["flat",20],["crest",4,1]]'> <out.png>`: a run as a strip of pictures without a browser; `--end` shows how it failed, `--sheet` a sheet of random machines. The quickest way to see why something fails.
- `run-order.sh`: everything.

Not used by a delivery yet, tried only on the short roads of `sim-check.js`: water, lava, snow, ice, loops, weak bridges over a pit, the avalanche.
