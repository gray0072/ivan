# The screens as built

The page is one canvas `#game` (the drive, painted by `render/`), the driving row `#hud`, one screen `#screen`, one dialog `#dialog` and one line of messages `#toast`. `ui/ui.js` shows a screen or a dialog from an object `{ html, after, acts, key, frame, resize, leave }`; a press on `[data-act]` calls its act. The button with `data-default` is pressed by Space and Enter; one with `data-spend` never is.

## The flow (`game.js`, `Flow`)

title → post office (map) → scouting → garage → drive → result → scouting of the next delivery.

- **The first start is shorter:** Play → Grandpa's letter → delivery 1 drives at once. The pedals explain themselves on an easy road; scouting and the garage come with delivery 2, when there is a reason to shape the machine.
- **After a failure:** 0.75 s of the crash in slow motion, then the card. "Try again" (Enter, R) drives from the last mailbox, or from the start when there was none, on Hard always, and after a change of the level. "Garage" (G) and then "Start" are two presses. R or Enter during the slow motion skips the card.
- **The test hill** (`data/test-hill.js`) starts and ends with one press; a failure there is only a new start.
- **The endless road** of a region opens after its first two deliveries; it goes through the garage too, with two crates.

| Screen | File | Notes |
|---|---|---|
| Title | `ui/menu.js` | the bot drives delivery 1 behind it, pushed to the right (`html.titled`); level, language, sound and music |
| Letters | `ui/menu.js` | `showLetter(letter, label, then)`; the words are in `data/story.js` |
| Post office | `ui/map.js`, `ui/map-art.js`, `data/regions.js` | scrolls sideways; the next delivery pulses; one closed region in fog says what opens it, later ones are not shown |
| Scouting | `ui/scout.js` | the profile (`Render.profile`), cargo, surfaces, weather, the time for the star, one line of a person. Never the answer |
| Garage | `ui/garage.js` | below |
| Workshop, my machines, album | `ui/workshop.js` | upgrades and paint for coins; 12 saved machines; the named shapes, secret ones only counted |
| Drive | `ui/hud.js`, `core/input.js` | below |
| Failure, result, pause | `ui/result.js` | a joke, the cause, the place, a hint; three stars one by one with the reason of each missing one |

## The garage

- **Seven handles:** length, height, front wheels, rear wheels, bed, the place of the engine, the place of the energy (6 places each). They are pulled with a finger or the mouse; the nearest handle within 40 px answers. The handles push each other apart to at least 46 px, a thread leads to what each one holds.
- The same with − / + (42 px high), ← → for the value, ↑ ↓ for the next handle, Z undo, T test hill, Enter start.
- What does not fit: a longer machine is made at once when that helps ("Longer now, so that everything fits."); otherwise the refusal says what to do first.
- **Gauges** (`ui/gauges.js`) count the cargo of the delivery in the bed, packed as the sim does it: weight, balance (also the black and white mark on the machine with the line to the road), climbs up to N° on grass with what happens then (it tips, it slips, no pull: the smallest of the three wins), range on a road with the hills of this one, with a red line at its length. They are measured against real drives by `tools/gauges-check.js`: after a change of the engines, masses or friction run it, and correct `SLIDE` and `WORK` when it fails.
- **Parts:** good and bad in few words (`data/part-texts.js`); the next closed part of a kind is one grey line with its delivery; new parts carry a red dot until their drawer was open.
- The strip below is the road with a cross at the last failure.

## The drive

- The HUD is one row of 44 px at the top. Heat shows from 40 %. The strip in the middle is the road with the machine, the mailboxes, the ghost and the last failure.
- **Touch:** the left half of the screen below the row is the brake, the right half the gas; the pictures of the pedals only show it. Horn and gadget are round buttons above the gas. Each finger is followed by its id and may slide from one pedal to the other.
- In portrait a line asks to turn the phone; the game goes on without it.

## Sound

`core/audio.js` makes every sound; `ui/sounds.js` decides which event makes which. One master gain, a gain for the effects and one for the music; at most 26 short sounds at once. Engines: petrol, diesel (a slow knock), electric (a whine), turbo (a whistle that follows the spool). The music is a quiet pluck over a bass from the scale of each region; two of eight bars rest. Music and sound have their own switches.

## The save

`core/save.js` checks every field on its own; a machine from the save goes through `Build.fix` before it is used. In addition to the contract: `music`, `openTo` (the cheat Alt+1…7), `seen` keys `intro`, `pull`, `tip.*`, `new.<part>`.

## Adding things

- A delivery: its track in `data/tracks/`, its place comes from `data/regions.js`; its line and its letter by number in `data/story.js`.
- A cause of failure: `STORY.fails` and `STORY.hints`. A part: `PART_TEXT` and a small drawing in `ui/glyphs.js`.
- Every text in both tables; `tools/texts-check.js` finds missing and spare keys, also those of the data.

## Checks

| Check | What |
|---|---|
| `node hill-courier/tools/texts-check.js` | every text of the code and the data in RU and SV, no spare keys, no lost placeholder |
| `node hill-courier/tools/gauges-check.js` | the climb and the range of the garage against drives of random machines in the sim |
| `tools/shots.js` (steps for `tools/cdp.js`) | every screen on 873 × 393, 393 × 873, 1366 × 768: cut texts, overlaps, buttons under 40 px |
| `tools/flow-check.js` (steps for `tools/cdp.js`) | the way through the game with real touches, mouse and keys; the speed of a new try; broken saves |

`GAME=<url>` lets both run on another copy of the page.
