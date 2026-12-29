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
- **Bridges** break by the measured load (`limitKg`, averaged over 0.18 s). The planks of a falling one drop faster behind a heavier machine.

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

"One step off", "clean" and "in time" are shares of the machines that passed. The usual machine passes all five. Long and high passes all of region 1 with nearly every build: the next regions must answer it (low tunnels, wind, weight limits).

## Tools

All start with `bash hill-courier/tools/cpu4.sh node hill-courier/tools/…`.

- `sim-check.js [section]`: determinism, calm rest, no tunnelling, energy, every engine and gear, each surface, bridge, gadget, the hidden parcels, legal builds, the time of a frame. After every change of `sim/` or `constants.js`.
- `feel.js [--all]`: the figures above with the ranges that count as right.
- `balance.js [--quick] [--only valley-3] [--diff hard] [--builds]`: the table and the goals of the difficulty curve.
- `film.js <delivery | '[["flat",20],["crest",4,1]]'> <out.png>`: a run as a strip of pictures without a browser; `--end` shows how it failed, `--sheet` a sheet of random machines. The quickest way to see why something fails.
- `run-order.sh`: everything.

Not used by a delivery yet, tried only on the short roads of `sim-check.js`: logs, boulders, wind, water, lava, mud, sand, snow, ice, walls, loops, weak bridges, the chase and the race. The front of an avalanche or a rockfall is only a line that moves (`Hazards.happen`), without falling bodies.
