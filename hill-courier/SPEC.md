# Hill Courier

A physics driving game in the spirit of Hill Climb Racing: two pedals, hills, air tilt, energy, coins. Two things make it its own game: **the cargo in the open bed is a real physical load**, and **the player finds the shape of the machine that fits the road**.

Status: complete: 30 deliveries in six regions, three on the secret Moon, an endless road in each region. What was built when, and what is still open: [spec/plan.md](spec/plan.md).

| Working on… | Read |
|---|---|
| the interfaces between the folders (build, track, run state, events, save) | [spec/contracts.md](spec/contracts.md) |
| the look: style, palettes, the camera, Render for the screens, how to add a region or a part | [spec/look.md](spec/look.md) |
| the regions, the deliveries, the parts' order, the story | [spec/world.md](spec/world.md) |
| a screen, the garage, the controls, the sound, the texts, the save | [spec/screens.md](spec/screens.md) |
| the driving feel, the physics, parts, cargo, roads, the balance and its tools | [spec/sim.md](spec/sim.md) |
| what to build next, the checks | [spec/plan.md](spec/plan.md) |
| round 5, running now: every road asks for a part or a shape | [spec/round5.md](spec/round5.md) |
| what a road says before the drive, after a failure and when it gets plain | [spec/clues.md](spec/clues.md) |
| rules for the session agents | [docs/super-mode-rules.md](docs/super-mode-rules.md) |

## Idea and story

A landslide cut the mountain villages off. The player repairs Grandpa's old pickup and opens the post again. Every delivery brings a village back to life. The rival, the courier drone **SkyDrop**, is fast, proud and drops everything. The end: bring the lamp to the lighthouse on the summit, so that everybody finds the way home. Funny and warm, for a child of 10 and an adult.

## The loop

1. **Post office (map).** Pick a delivery (or the endless road of a region).
2. **Scouting.** The profile of the road, its surfaces, the weather and the cargo are shown. Never the answer.
3. **Garage.** Shape the machine, put in the parts, try it on the test hill.
4. **Drive.** Deliver the cargo. After a failure the game shows the place and the cause, and one button leads back to the garage or to the start.
5. **Result.** Stars, coins, a letter from the village, sometimes a new part or a blueprint.

A rebuild is free and instant. A restart takes under a second. No paid tries, no waiting, no grind.

## The machine

**The shape is all open from the first minute** and costs nothing: length, height over the road, the front and the rear wheel size, the place of the engine and of the battery or tank (front / middle / rear, low / high), the depth of the bed. Every setting has a few steps, so a shape is easy to hit.

**Parts are opened by the story**, at the latest by the delivery that teaches them. They are different, not better:

| Engine | Strong | Weak |
|---|---|---|
| Petrol | even, simple | never the best |
| Diesel | pulls up steep hills | heavy, slow |
| Electric | full pull at once, charges downhill | needs a battery |
| Turbo | the fastest once spinning | pulls late, overheats |

| Energy | Strong | Weak |
|---|---|---|
| Small tank / Large tank (petrol, diesel, turbo) | light / goes far | runs dry / heavy, sloshes |
| Light battery | weighs almost nothing | small charge |
| Heavy battery | goes far, low weight steadies the machine | weight |
| Quick battery | charges a lot downhill | small store |
| Solar battery | charges while driving | nothing in caves and at night |

Cold weakens every battery.

| Running gear | Strong | Weak |
|---|---|---|
| Plain wheels | fair everywhere | the best nowhere |
| Fast wheels | speed, rock | slide on ice, sink in mud |
| Tracks | mud, sand, deep snow, ditches | slow |
| Sticky wheels | walls, loops, even ceilings | clog with sand; a puddle washes them |
| Studs | ice | slow on rock |

**Gadget (one):** winch, wing, booster, floats, cargo magnet, jump spring. **Spare gear:** a second running gear may be carried and changed at a mailbox; it takes the room of one cargo piece.

**Named shapes are discovered, not sold.** A machine close to a known shape that finishes a delivery puts its blueprint into the album: Dachshund (long, low), Grasshopper (tall, big wheels), Mosquito (short, light), Bull (long, heavy), and secret ones.

The physics does the judging: no hidden bonus for "the right" shape. A long low machine climbs because its centre of mass is low and between the axles, and hangs on a sharp crest because its belly touches it.

**Upgrades** (coins): engine, grip, springs, energy, turning in the air, straps, coin catcher, gadgets, ten levels each with growing prices and shrinking gains, and paint. They help, they never replace the shape or the right part. The farther the region, the more its roads pay.

## The cargo

Loose bodies in the bed. Each piece has a condition; a hard knock lowers it, a piece that falls out is lost. Kinds: crates, watermelons (roll), a cake (hates shaking), an aquarium (water sloshes), sheep (hop), balloons (lift), eggs, pipes (long), an anvil (heavy), a sleeping bear (do not use the horn), fireworks (hates heat), the lamp.

## The road

- Surfaces: grass, dirt, rock, mud, sand, snow, ice, water, metal.
- Things: rope bridges, weak bridges and thin ice (break under weight), low tunnels, boulders, walls, loops, ceilings, cows, wind, falling rocks, lava, an avalanche.
- **Routes for different machines:** a cliff has a low tunnel, a wall for sticky wheels and a jump over it. Different ways to the goal, not a lock and a key.
- **The horn** drives cows away, wakes the bear and brings the avalanche.
- **Mailboxes** are checkpoints; the spare gear is changed there.
- **Coming back:** the first region already shows walls and tunnels with hidden parcels that only a later machine reaches.
- **The road starts easy and grows harder:** see "Difficulty curve".
- **The special delivery** ([spec/special.md](spec/special.md)): after No. 10 a new road every day, made from proven pieces with two or three questions for one machine, and a stamp for who brings it. No timer, nothing lost on a missed day.

## Failure

Causes, each shown with its place on the profile: tipped over backwards / forwards, hung on the belly, no energy, stuck in mud / snow / sand, no grip, too tall for the tunnel, the bridge or ice broke, cargo lost, caught by the event, drowned, burnt. After several failures the mechanic gives a hint about the shape in words ("Maybe lower?"), never the build.

| | Easy | Medium | Hard |
|---|---|---|---|
| Energy | × 1.3 | × 1 | × 0.9 |
| Cargo toughness | × 1.5 | × 1 | × 0.8 |
| Time for the star | × 1.3 | × 1 | × 0.9 |
| A crash | back to the last mailbox | back to the last mailbox | the delivery starts again |
| Hints | after 1 failure | after 3 | none |

## Stars and records

Three stars: delivered; the cargo in good condition (at least 90 %); in time. The best run is kept as a ghost. Endless road per region: how far on one charge, with energy cans on the road; the record is kept per difficulty.

## Difficulty curve

Measured, not guessed. From delivery 4 on a road asks for a part or a shape and says so (`needs` in `data/tracks/`); without it nobody arrives (`tools/gate-check.js`). So there are two questions: does the player find the answer (the sign, the letter, the hints; only people can tell), and how hard is the road with the answer. The tools measure the second one:

- **Pass share** (`tools/balance.js`) = the share of random machines that hold the needs, with the upgrades of that time, with which a careful driver delivers on Medium. 40 to 95 % for each delivery: the rest of the machine matters, but the answer is an answer. The mean of a region falls slowly or stays. Deliveries 1 to 3 ask for nothing: 90, 85 and 65 % at least, of all machines. The two events that end a region (15, 25) keep 35 % and more.
- At least three clearly different shapes pass, or as many as the needs allow; a passing machine still passes with one setting moved by one step in at least half of the cases (no pixel hunting).
- **Tries** (`tools/child-check.js`) = a late and learning hand with a sensible machine that holds the needs. Easy: at most 3 in the median, 90 % arrive within 12; Medium: 4 and 80 %; Hard: 40 % arrive. No road is more than twice as hard as both its neighbours, except the events.
- The third star: about 60 % of the clean drives of sensible machines are in time (`balance.js --par`).
- A new thing comes alone first, in a safe place, before it is mixed with others.
- A hard road is hard because of the machine, not because of luck: its best machines pass with other hands too (at least 75 %).
- No machine passes more than 40 % of the deliveries 4 to 30 (`gate-check.js owner`); every engine, gear and gadget is needed somewhere or is one of two answers.

## Controls

- Gas: → or D. Brake and reverse: ← or A. In the air they tilt the machine. Horn: Space. Gadget: ↑, W or Shift. Restart: R. Pause: Esc or P.
- Touch: the brake pedal at the left bottom, the gas pedal at the right bottom, the horn and the gadget above the brake (the road ahead comes from the right). Two pedals instead of the repo's joystick, because the game has one direction.

## Cheats (keyboard only, marks the run or the save as cheated)

Alt+1…7 open a region with its parts; Alt+E full energy; Alt+F jump to the next mailbox; Alt+C 1000 coins. Each shows a banner. A cheated run never writes a record.

## Repo rules that apply

English source, `tr()`, RU and SV tables; three difficulties; a sound switch; offline PWA; no build step; storage prefix `hillCourier.`; the gallery card and three READMEs. Reference phone: 873 × 393.

## Out of scope

Multiplayer, cloud save, a track editor.
