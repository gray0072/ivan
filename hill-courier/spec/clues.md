# How the player finds the machine

Rule (the owner, round 5): the screen never says which machine to take. The player finds it: **the line before the drive tells of the trouble, the first failure shows the reason, Greta's riddles narrow it down, and only then comes a plain sentence.** Part of [SPEC.md](../SPEC.md); what each road asks for: [round5.md](round5.md).

## The ladder

| Step | Where | What it may say |
|---|---|---|
| 1. The line before the drive | `STORY.before` (`data/story.js`) | the trouble, in the voice of the person. Never a part, never "low", "light", "with a rope". A number only when it stands on a sign of the road too |
| 2. The signs | scouting, strip | the limit of a gate, a beam, thin ice, a low roof; the degrees of a steep hill. Red when the machine of now does not pass |
| 3. Over the road | `STORY.calls`, `HUD.nudge` | 5 s without getting farther: a joke and the button "Garage". No cause, no part |
| 4. The card | `STORY.fails` | the cause; with a limit both figures: "Too high: 1.5 m. The way is 1.3 m high." |
| 5. The riddle of the road | `STORY.clues[n][need]`, then `STORY.hints[cause]` | from the 1st failure on Easy, the 3rd on Medium, never on Hard. Said while the machine lacks the need, after a failure that shows it (`on`) |
| 6. The plain sentence | `STORY.needs`, `Needs.hint` | **from the 3rd failure on Easy, the 6th on Medium, never on Hard.** First the need that the last failure was about; a need that no failure has shown yet waits three more failures |

**The driving has the same two steps** (`STORY.drive`): a riddle beside those about the machine, then from the failure of step 6 on plain words ("Let go of the gas before the humps, or lower the belly one step"), when no plain sentence about the machine is due. On the Moon it has lines of its own. A machine that has all that its road asks for hears of the driving first, and no hint about a thing the road asks for and the machine has: each hint says what it is about (`of`), `Needs.met` what is fulfilled. The belly is only called to go lower when the road allows it (`Needs.lower`).

On a special delivery ([special.md](special.md)) the ladder is the same: step 1 is the order of the customer and one line for each question (`SPECIAL.asks[question].say`), step 5 the riddle of the question (`clue`) before the general ones; `core/daily.js` puts them into `STORY.clues` under the id of the road.

The gauges of the garage judge the machine that stands there on the ground of this road and name no part ([screens.md](screens.md), "The garage").

## Road by road

| No. | What the line says | What the first failure teaches | Greta's riddle, in short | The plain sentence names |
|---|---|---|---|---|
| 4 | the hill is steep, the bell is heavy, halfway everybody puffs | the engine fades on the hill, the wheels hold | one who got up said tok, tok, tok, another one took very small steps; then the ox | a diesel, or petrol with small wheels and the small tank |
| 5 | the bridge carries 580 kg, cake and all (the sign) | the scale: own weight and limit | the scale counts everything | a light machine |
| 6 | the street lies under the bog, the last visitor is still in there | sinks to the axles at any speed; the boards break | wheels never come out; who is so light that the boards hold? | tracks, or a light machine |
| 7 | the door is 1.4 m high (the sign), the roots think about moving | the beam: own height and limit | it is somebody else's turn to move | a low machine |
| 8 | the hill is as slippery as soap, three times down without the milk | the wheels spin, no run-up is enough | look at the top of the hill; what does one hang on a hook? | winch |
| 9 | the lock is a room of 2.5 m (the sign), sheep hop | the rear arm knocks on the tail: own length and limit | the tail wants to come along at once | a short machine |
| 10 | three fences, a hen asleep on each: will you knock? | the fence swings and holds, with and without a run-up | "Will you hop?" was meant as a joke; the frog | jump spring |
| 11 | not one drop of the salt river into the tank | the river comes over the edge of the bed | could the bed sit higher? the heron | a high machine |
| 12 | sun, sand, nothing to drink, the last customer waves | empty at the same place, or stuck in the sand | what did they all forget to pack? small wheels for breakfast | large tank; big wheels, tracks or winch |
| 13 | the door is halfway up the wall, the other way fell in | it does not go up a wall, a run-up does not help | a fly walks up, Ella's piano went up too: look at the top of the wall | sticky wheels or the winch |
| 14 | 16 m of canyon, a short run-up, the parcels live there | too slow at the edge; the card says how much was missing | SkyDrop takes his loudest motor; which engine howls? | turbo, with fast or big wheels |
| 15 | sometimes a stone comes down, sometimes all | the rocks catch up | what on board slows you down? | nothing: every machine can do it |
| 16 | pure ice before the door, a guest was nearly here four times | the wheels spin at the foot of the ice | the paws of Lars's cat; the rocket at New Year | studs or the booster |
| 17 | the glacier has grown down almost to the road, something says "blub" under the snow | the roof: own height and the height of the way; then the bog | the glacier does not pull in its belly; the bog likes round feet | a low machine, tracks |
| 18 | the ice counts everything, one herring too many | the ice breaks: own weight and what it carries | the fish count every spoon | a light machine |
| 19 | the bridge is gone, the river is deeper than a hat | goes under | the ducks never asked about the bridge | floats |
| 20 | the jump is a polished mirror, the class still stands at the bottom | the wheels spin on the mirror, no run-up is enough | let the wheels rest; what pushes without touching the ground? | booster |
| 21 | the candle goes out after two steps, the head bumps after three | the engine coughs and stops; the beam | what on board is a candle too? | electric engine, a low machine |
| 22 | one more way, over the ceiling; the sheep do not know yet | falls into the lava, or the sheep fall out | which wheels hold upside down? who holds the sheep? | sticky wheels, magnet |
| 23 | a grating where a guest lost both shoes, a garden of stumps | a wheel falls in, or the belly sits on a stump: both figures | the guest had small feet; who wants to lie on the stumps? | big wheels or tracks, a high machine |
| 24 | a short lock, then an oven: a cake arrived as toast | the lock: own length; the fireworks go off, two bars show who heated them | "I do not burn, I only hum" | electric engine, a short machine |
| 25 | the Kettle is humming, oh; the anvil is heavy, the cake is soft, the lava waits for nobody | the lava catches up | better take no breaks | nothing: every machine can do it |
| 26 | the wind brought a goat and its owner, so there is a scale | the scale: own weight and what it wants | the church tower stayed: why? | a heavy machine |
| 27 | ice and bog have not spoken for years | wheels that pass the one half stop in the other | you may bring more than one pair | studs and tracks |
| 28 | an ice slide, 16 m of nothing, at the edge all are equally fast | falls short, however fast; the card says how much was missing | who does not fall? what carries or pushes in the air? | wing or booster |
| 29 | two buttons far apart, then fences | the gate: own length and the distance | the long legs; hens that fear no run-up | a long machine, jump spring |
| 30 | the last hill, bad air, bog, ice and no can: all have come | one after another, each at its place | each asks what its road asked before | electric engine, a big battery, studs and tracks |
| 31 | two buttons far apart, and a very short builder | the gate, then the beam: both figures | the builder liked sausages: long and low | a long, low machine |
| 32 | a crater of 74 m; who weighs nothing holds on to nothing, and there is no air to flap in | falls short, however strong; the card says how much was missing | SkyDrop's rotors have no air to stir; what flies up at New Year without wheels and wings? | booster |
| 33 | something grows on the road, nobody mows it, only a cow lives there | the belly sits on the stumps: own air and their height | step over it or hop | a high machine, or the jump spring |

**Two answers** (`any`: 4, 6, 12, 13, 14, 16, 23, 27, 33): the riddle hints at both and calls none the only one. Where the sentence made from `needs` would name only the first one, `plain` in `STORY.clues[n].any` says both; `like` holds back the general riddles about these keys.

A new road with `needs` gets its line by rule 1, an entry in `STORY.clues` (also an empty `say`, for the order of the plain sentences) and a row here. `tools/texts-check.js` asks for the translations.
