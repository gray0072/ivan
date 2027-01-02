# The screens as built

The page is one canvas `#game` (the drive, painted by `render/`), the driving row `#hud`, one screen `#screen`, one dialog `#dialog` and one line of messages `#toast`. `ui/ui.js` shows a screen or a dialog from an object `{ html, after, acts, key, frame, resize, leave }`; a press on `[data-act]` calls its act.

**Presses:** a finger acts when it goes up over the same act and argument it went down on, whatever was redrawn in between; long holds and small slides count, the browser's own click after it is swallowed. A dialog with `sudden: true` (the failure card) ignores fingers for the first 0.28 s, so that a thumb still on the pedal does not press "Try again" or "Garage". Mouse and keys use the click. Buttons that no screen owns (`pause`, `leaveTest`) are in `COMMON`.

 The button with `data-default` is pressed by Space and Enter; one with `data-spend` never is.

## The flow (`game.js`, `Flow`)

title → post office (map) → scouting → garage → drive → result → scouting of the next delivery. After the last delivery of a region the map comes in between: its villages wake up there, then the map goes on to the next delivery by itself. After No. 30 the ending comes (`LAMP` in `game.js`). The map opens at the road one comes from, or at the next delivery when that one was just delivered (`Flow.last`); only the villages of that region wake up before one's eyes.

- **The first start is shorter:** Play → Grandpa's letter → delivery 1 drives at once. The pedals explain themselves on an easy road; scouting and the garage come with delivery 2, when there is a reason to shape the machine.
- **Behind the start** ends with the card "The post is over there!" (`wrongWay`): it explains the two pedals and is no failure of the machine.
- **After a failure:** 0.75 s of the crash in slow motion, then the card. "Try again" (Enter, R) drives from the last mailbox, or from the start when there was none, on Hard always, and after a change of the level. "Garage" (G) and then "Start" are two presses. R or Enter during the slow motion skips the card.
- **No dull waiting:** a machine that has not got farther for 5 s gets a word over the road (`STORY.calls`, Greta or the driver) and beside it the button "Garage" (G): one press and this try counts as failed there. The card comes after 11 s, or with the second run-up in vain; at a wall after 8 s (`RULES.noWayS …`, `Sim._nowhere`). Never while it still gains ground or a gadget is at work; the word goes as soon as it gets on.
- **The test hill** (`data/test-hill.js`) starts and ends with one press; a failure there is only a new start.
- **A new region** begins with Grandpa's letter over the scouting, once (`seen['region.<id>']`).
- **The first start of a road** paints its pictures (`Render.prepare`, 0.2–1.3 s on a work computer, more on a phone). The curtain (`#curtain`, `Flow.mode === 'load'`) is on the screen before that begins; only transforms move on it, so its wheels turn while the page is busy. A road that was painted last starts at once: the next try takes under 0.2 s.
- **The endless road** of a region opens after its first two deliveries; it goes through the garage too, with two crates. It is the same road at every start: it can be learned, the record means something, and the ghost of the best run drives along. Flags stand on it (`FLAGS` in `data/regions.js`, 100 m apart at first, later 500 m). The next flag, the record (a star) and the ghost are on the bar at the top while driving; the card at the end names what is nearest: the record or the next flag.
- **The special delivery** ([special.md](special.md)): a red envelope hangs in the corner of the map. From No. 5 on it is grey and says when it will come; after No. 10 it flaps while today's road waits, and has a tick when it is delivered. A press leads to the scouting of the road (the first time with a letter of Greta); when it is delivered to a dialog: "Tomorrow there is a new one", "One more", the stamps. After the result the map, not the next delivery.

| Screen | File | Notes |
|---|---|---|
| Title | `ui/menu.js` | the bot drives delivery 1 behind it, pushed to the right (`html.titled`); level, language, sound and music |
| Letters | `ui/menu.js`, `ui/faces.js`, `ui/stamps.js` | `showLetter(letter, label, then)`; the words are in `data/story.js`. The stamp shows what the village got |
| Post office | `ui/map.js`, `ui/map-art.js`, `data/regions.js` | scrolls sideways; the next delivery pulses; one closed region in fog says what opens it, later ones are not shown. A village sleeps (blue walls, dark windows) until its delivery; then it has light, smoke and the picture of its stamp: a bakery, a bridge, a workshop. The endless road shows the record and the next flag |
| Scouting | `ui/scout.js` | the profile (`Render.profile`), cargo, surfaces, weather, the time for the star, one line of a person. Never the answer. Two ways on: "Start", green, the last button, Enter; before it "To the garage", plain, with a yellow dot while no machine was ever shaped or a new part waits there |
| Garage | `ui/garage.js` | below |
| Workshop, my machines, album | `ui/workshop.js` | below, "The workshop"; 12 saved machines; the named shapes: found ones with a name and a joke (a press builds the shape), the others as a riddle, four with their shadow, four secret ones with a question mark. When the machine in the garage takes a shape that is still a riddle, one line says so, once |
| Special delivery, stamps | `ui/special.js`, `ui/stamps-special.js` | the envelope, its dialog, the page of the stamps: 28 drawings, the missing ones as a shadow with the name of who has been met already, without a shadow of the secret region. The album of shapes and the page of stamps lead to each other |
| Drive | `ui/hud.js`, `core/input.js` | below |
| Failure, result, pause | `ui/result.js` | a joke, the cause, the place, a hint; beside the title what makes one try again: at a gap how much was missing (centimetres under 300, then metres, other words when it was almost half of the gap), "Only N m were left!" under 45 m, else "N m farther than before!". Every card fits a phone of 873 x 393 without a scroll bar, also with the longest hint (`ONLY=cards tools/shots.js`). After the first somersault out of a flight two pictures of the pedals in the air stand in place of the road (`seen['tip.air']`). When heat broke the load, two bars stand there: how much of it came from the ground and how much from the engine of this machine. Three stars one by one with the reason of each missing one |

| Ending | `ui/ending.js` | four pictures with one line each, from `STORY.ending`: the view over all villages in which the drive has just ended (`Render.vista`; it is not told twice), buns in the valley, tea on the bench, the Moon that blinks. The letter of No. 30 opens it again with `UI.show('ending', 'again')`: then the villages light up once more. The letter of No. 33 opens the last picture of the Moon in the same way (`telescope` in `ui/scout.js`, painted by `Telescope.scene`) |

## The garage

- **The note over the machine** says one thing: that a new part waits, how to pull, or that a piece of the load only stands on another one with its foot above the walls of the bed, and what would hold it (`Gauges.stands`). It goes as soon as it is no longer true.
- **The weight is exact to the kilogram**, so that the sum is the one the scales and the bridges use.
- **On a low phone** the squares of the parts shrink to what the four gauges leave; on a narrow one the test hill is only its picture and the load is seen in the bed only.

- **Seven handles:** length, height, front wheels, rear wheels, bed, the place of the engine, the place of the energy (6 places each). They are pulled with a finger or the mouse; the nearest handle within 40 px answers. The handles push each other apart to at least 46 px, a thread leads to what each one holds.
- The same with − / + (42 px high), ← → for the value, ↑ ↓ for the next handle, Z undo, T test hill, Enter start.
- What does not fit: a longer machine is made at once when that helps ("Longer now, so that everything fits."); otherwise the refusal says what to do first.
- **Gauges** (`ui/gauges.js`) count the cargo of the delivery in the bed, packed as the sim does it: weight, balance (also the black and white mark on the machine with the line to the road), climbs up to N° with what happens then (it tips, it slips, no pull: the smallest of the three wins), range on this road, with a red line at its length (on the Moon the range of an engine that burns is called "Goes with its air"). The climb has a red line too: the hardest hill of this road (`Gauges.steepest`: a wall on the only way, else ice without a swing before it, else the steepest slope over 3 m), and its bar turns orange when it ends before the line. It is measured on that hill: its ground (ice and walls have their picture before the name), its length, its run-up, its hook for the winch, its wall for sticky wheels, the better one of two pairs of wheels. The range never counts a place where the machine gets stuck: the drive goes on behind it, and then the bar is orange only when much is missing. Weight and height have their red line also on thin ice and under a low roof (`Barriers.limits`). From 30° on (`Gauges.SIGN`) the scouting picture and the strip show a yellow sign with the same number at that place. It says what the road is like, not what to build.
  - `Gauges.of` is a quick estimate while a handle is pulled; its figures are half faded. After 0.25 s of rest `Gauges.probe` drives the machine in the sim, up straight hills with full gas (at the angle of this road's hardest hill also with a careful foot, when full gas throws it over) and once along this road with the bot, 5 ms a frame, and the true figures appear. It is right by itself when 2a changes engines, masses or friction; `SLIDE` and `WORK` only improve the estimate.
- **Showing instead of telling:** until the first change (`seen.pull`) a hand pulls the length and then the height, and the picture of the machine follows. The machine itself does not change.
- **Parts:** good and bad in few words (`data/part-texts.js`); the next closed part of a kind is one grey line with its delivery; new parts carry a red dot until their drawer was open.
- The strip below is the road with its gaps, bridges and water, a cross at the last failure, the sign of the steepest place and the signs of what bars the road. The words about the last try stand where they cover none of them; when there is no such place "Last time:" goes, upright they have a line of their own.

## The workshop

Two tabs, upgrades and paint. Each of the eight upgrades is one card: what it does in a few words, a bar of ten, what it gives now and with the next level ("+14 % → +16 %"), the price. A price that can be paid is green; a grey one answers a press with how many coins are short. Two columns on a phone in landscape, one upright, without scrolling. A press buys at once: a short sound that rises with the level, the new piece of the bar grows, the button under the finger is the next level. The list is written anew, the window is not, so one can press again and again. The gadgets' card is closed until the first gadget is there (after No. 4).

The yellow dot on its button in the garage is lit when something can be bought that could not be bought when the workshop was last looked at (`Progress.shopNews`), not as long as there are coins.

## The drive

- The HUD is one row of 44 px at the top. At the first start the gas pedal calls with a hand; near a cow the horn does, with one line the first time (`seen['tip.cow']`). Heat shows from 40 %. The clock stops with the delivery (`run.endT`). The strip in the middle is the road with a mark for SkyDrop in the race and for the front that chases (rocks, snow, lava), the machine, the mailboxes, what bars the road (a striped post, no words), the ghost and the last failure. When energy or cooling runs short only the frame of its bar flashes: a bar that is red all over looks full.
- **Touch:** the left half of the screen below the row is the brake, the right half the gas; the pictures of the pedals only show it. Horn and gadget are round buttons above the brake: the road ahead comes from the right, and the right thumb stays on the gas while the left one honks at a cow. After the first delivery the pedals are paler, so that the dangers are seen through them. Each finger is followed by its id and may slide from one pedal to the other.
- **Spare wheels:** near a mailbox that was reached, a green button (E on the keyboard) changes to the wheels in the bed. The machine has to stand; a line says so, the first time as a tip (`seen['tip.swap']`). The rule is `Sim.swapGear`.
- The coins on the road fly to the counter as they are worth on this drive (see Coins). On an endless road the counter grows slower the more coins there are.
- In portrait a line asks to turn the phone; the game goes on without it.

## Sound

`core/audio.js` makes every sound; `ui/sounds.js` decides which event makes which. One master gain, a gain for the effects and one for the music; at most 26 short sounds at once. Engines: petrol, diesel (a slow knock), electric (a whine), turbo (a whistle that follows the spool). `LOUD` says how much louder than written a sound is that has to be heard over the engine. The music is a quiet pluck over a bass from the scale of each region; two of eight bars rest. Music and sound have their own switches.

**Measured, not heard** (`tools/sound-check.js` renders the game's own code and compares it with its `LIMITS`; LUFS is loudness as the ear weighs it): an engine is at about -44 at idle and -32 at full load, all four within 1 dB; the music lies 6 to 8 dB under it; what tells something (coin, can, mailbox, landing, metal, crack, crash, horn, moo) at least 3 dB over it; nothing that lasts has more than a trace above 3 kHz: the whines stay under 2 kHz, the wind is cut at 1.3 kHz. Nothing clips, nothing clicks, the longest hole in the music is a second.

**Only an ear can decide:**
- whether the diesel's knock and the electric whine are pleasant after twenty minutes, and whether the four engines can be told apart with closed eyes;
- whether the low half of the petrol and the diesel engine is missed on a phone: at idle a small loudspeaker gives almost nothing of it, at full load it is there;
- whether the cow is a cow, the sheep a sheep, and the failure (a shrugging tuba) funny the tenth time;
- whether the melodies fit their regions, and whether 6 of 8 bars with notes are too many for the garage, where one stays long;
- the way from the coin (-28) to the crash (-25): enough of a difference for a surprise, or not.

## The save

`core/save.js` checks every field on its own; a machine from the save goes through `Build.fix` before it is used. In addition to the contract: `music`, `openTo` (the cheat Alt+1…7), the `seen` keys (contracts.md, Save).

## Coins

`core/progress.js` counts them (`coinValue`, `purse`, `pay`) and sells the upgrades (`price`, `buy`); the numbers are `PAY`, `UPGRADES` and `UPGRADE_PRICES` in `constants.js`.

- **The farther, the more:** a coin of the valley is worth 5, of the summit 11, of the Moon 13 (less than before the special deliveries: they bring a good part of the coins now); a star is always worth five coins, a hidden parcel ten, both once. A road that is delivered already pays 40 % a coin.
- **The endless road** pays like a known one, and every coin counts a little less than the one before: 100 coins as 79, 300 as 155, never more than 200 (`PAY.endless`). So a far drive pays more than a short one, but nobody has to drive for ever.
- **Eight upgrades with ten levels**, 90 to 2200 coins a level, 59 120 in all. A level adds 0.85 of what the one before added. At the last level: engine +24 %, grip +18 %, springs +45 %, energy +38 %, turning in the air +40 %, straps +40 %, coins +30 %, gadgets +25 %: modest, so that none replaces the right part or shape.

`tools/coins-check.js` lets three players go through the game on paper. An average child (70 % of the coins, two stars) buys one or two levels after 29 of 30 deliveries and owns 43 % after No. 30; a good one (every road twice, all stars, far endless drives) 39 % after No. 15 and 68 % after No. 33, no upgrade over level 8; with a special delivery a day the child owns 50 %, the good one 41 and 73 %. After the end about 51 rounds of an endless drive and two known roads buy the rest. A special delivery pays the child about 119 coins, the same road as practice 40. Run it after a change of the prices, the coins on the roads or the number of deliveries, and with `--table` for `upgradesAt` in `tools/lib.js`.

## Adding things

- A delivery: its track in `data/tracks/`, its place comes from `data/regions.js`; its line and its letter by number in `data/story.js`.
- Something a road asks for: `needs` in its definition and the piece that asks ([contracts.md](contracts.md), "What a road asks for"). Nothing else: the scouting and the strip get a small sign at the place (red when the machine of now will not pass), the garage shows the row of the figure with a flag at the limit (the weight always; length, height, air under the belly and wheels only on a road that asks, the length also where there is room), the failure card says both figures, and after the 3rd (Easy) or 6th failure (Medium) the hint names the part ([clues.md](clues.md)).
- A cause of failure: `STORY.fails` and `STORY.hints` in `data/hints.js`. The game makes five of its own from what the sim says (`Flow.failed`): `wrongWay` (behind the start), `wall` (it tipped over within 4 s of standing up against a wall), `cargoBroken` (a `cargo` failure where the last piece broke in the bed and did not fall out), `cooked` (most of the harm was heat; `ui/result.js` decides) and the hints `air` / `airFront` (it turned over in a flight). A part: `PART_TEXT` and a small drawing in `ui/glyphs.js`.
- Every text in both tables; `tools/texts-check.js` finds missing and spare keys, also those of the data.

## Checks

| Check | What |
|---|---|
| `node hill-courier/tools/texts-check.js` | every text of the code and the data in RU and SV, no spare keys, no lost placeholder |
| `node hill-courier/tools/gauges-check.js` | the climb and the range of the garage against drives of random machines in the sim, measured and estimated |
| `node hill-courier/tools/coins-check.js` | three players on paper: what they buy after which delivery, what is left for after the end; an old save becomes a new one |
| `node hill-courier/tools/child-check.js` | how many tries a late and learning hand needs at each delivery with a sensible machine that holds what the road asks for, where and why it fails, which stars it gets (`--diff --build --only --max --kind`). Goals on all three levels are in its header. `balance.js` says what a machine can do, this one what a first meeting is like |
| `node hill-courier/tools/special-check.js` | the special deliveries: 300 roads driven anew with other hands, and the calendar of 400 days for every state of the game; `--make` finds the roads ([special.md](special.md)) |
| `tools/shots.js` (steps for `tools/cdp.js`) | every screen on 873 × 393, 393 × 873, 1366 × 768, the garage also on 667 × 375 and 740 × 360; every part in its square with every gauge whole and every name of a delivery over the garage (`ONLY=gauges`); cut texts, overlaps, buttons under 40 px; every letter beside a new part and in its dialog |
| `node hill-courier/tools/endless-check.js` | the endless road of each region driven by the bot with several shapes: nobody ends at once, another shape comes farther; `--find 30` looks for good seeds |
| `tools/play.js` (steps for `tools/cdp.js`) | no pass or fail: a delivery played on the page with real touches by a hand like a child's; a picture 1.2 s before every danger and of every failure card, and a diary of the tries |
| `tools/sound-check.js` (steps for `tools/cdp.js`) | every sound, engine, tune and three drives rendered and measured: loudness, peaks, clicks, holes, what lies above 3 kHz. `WAV=1` writes them as files for a person who can listen |
| `tools/showcase-slides.js` (for `tools/showcase.js`) | the ten pictures of the README and the gallery |
| `tools/flow-check.js` (steps for `tools/cdp.js`) | the way through the game with real touches, mouse and keys; the speed of a new try; broken saves |

`GAME=<url>` lets both run on another copy of the page.
