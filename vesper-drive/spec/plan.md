# Plan of the sessions

State: `-` not started, `run`, `done`. The coordinator keeps this table.

| Session | What | Checks | State |
|---|---|---|---|
| 1a | **City as data**: `data/city.js`, `sim/city.js` (compile, ground, walls, blocks, lanes, routes), all six districts, `docs/map.svg` | `tools/city-check.js`: everything connected, no road steeper than 14 %, no block on a road, ground() continuous, speed | done |
| 1b | **Car**: `data/cars.js`, `data/parts.js`, `sim/build.js`, `sim/car.js`, `sim/driver.js` (follows a path) | `tools/feel.js`: table 0–100, top speed, brake way, grip, drift hold per car and level; bot round a test loop | done |
| 1c | **Look 1**: `render/scene.js`, `sky.js`, `light.js`, `materials.js`, `car3d.js` (ten cars with their visual parts), `camera.js`, `studio.js` | pictures of every car, four times of day; calls and triangles | done |
| 1d | **Shell**: `core/`, `index.html`, `styles.css`, `game.js`, title, pause, HUD, touch, gamepad, sounds and music | flow check in Chrome with stubs, phone sizes, three languages | done |
| 2a | **City on screen**: roads, markings, buildings, lamps, signs, water, trees of all districts in chunks | pictures per district × day/night; budget | done |
| 2b | **Races and streets**: `sim/world.js`, `traffic.js`, `race.js` (circuit, sprint, drift, then the others), `data/races.js` | bot drives every race; no stuck cars | done |
| 2e | **Board and career, the rules only**: `sim/board.js`, `sim/career.js`, `data/rivals.js`, `data/career.js`, a bot career | `tools/career-check.js`: length, money, no dead end | done |
| 2c | **Screens**: race card, result, garage (parts, look, tune, dyno, cars), map, Board, story and hints on the screen | flow check with taps, three languages | done |
| 2g | **Balance on the real races**: career and story checks green again, chases, duels, drags, rivals on the streets at night, power cuts, cheats | all Node checks | done |
| 2h | **The real page**: index.html with the real modules, the 3D garage, loading, icon, manifest, READMEs | boots and plays in Chrome without stubs | done |
| 2i | **Speed and empty places**: frame garbage, start time, a real graphics card, side walls, the cathedral square, the white wet street | figures before and after | done |
| 2d | **First hour**: story start, hints, race cards, results, jobs, balance of the first two districts | fresh-player review | done |
| R1 | **Release 1**: icon, manifest, READMEs, gallery card, `sw.js`, push to `main` | run-order, pages open on the site | done 2026-12-31 |
| 3a | Drag, chase, duel, time trial, own routes, street names | | done, inside 2b and 2g |
| 3b | Tide and Low Road, power cuts, weather | | done, inside 2b and 2g |
| 2f | **Story as data and rules**: `data/story.js`, `data/hints.js`, `sim/story.js`, the hiding places of nine parts and nine tapes in the city | `tools/story-check.js` | done |
| 3c | Story on the screen: six leaders, tapes, Viggo's car, the Last Lap, ending | | done |
| 3d | Look 2: district landmarks, crowds, effects, replays / photo mode | | done in part, inside 2a, 5b and 5c |
| R2 | **Release 2**: the whole game | a bot reaches the end; 6–9 h | done 2026-12-31, together with R1 |
| 4a | **Safe roads and better bots**: steps and gaps without a barrier, bad drivers all over the city, rivals beside the player | tables before and after | done |
| 4b | **Review round 1**: an independent look at the whole game, findings by value | report | done |
| 5a | **Findings of review 1**: the first win, headlights, chases, money at the end, parts one can feel, phone upright, texts | the figures of the review again | done |
| 5b | **A city that is fun by itself**: a score for driving, boards, people, night traffic, small surprises | five minutes of free driving before and after | done |
| 5c | **Ghosts and "my car"**: a ghost in every trial, stickers, a number, a name plate, a photo mode, a last look | runs on the bots' tracks, stickers on every car, the world and the save the same after a photo | done |
| R3 | **Release 3**: 4a, 5a, 5b, 5c, the second copy of the save, repairs of the traffic; the end of the super mode | all Node checks and all browser checks on one state | done 2026-12-31 |
| R4 | **The car radio**: two stations of free music straight from the internet beside the game's own | `tools/radio-check.js`, all sizes and languages | done 2026-12-31 |

## What is open

Nobody works on this now. In the order of value:

1. **A person plays it**: the first two hours by hand, on Easy with a child and on Medium; every figure of the balance comes from bots.
2. **A real phone and a real gamepad**: only sizes and touches in Chrome were checked.
3. **Listen**: no person has heard the sound and the music, the checks run muted and look at levels only.
4. **The lost save**: the storage of a test Chrome came back empty after a reload some times, the cause is not known. The second copy in IndexedDB brings the game back (`tools/save-check.js`).
5. **Old Vesper on low quality** has no room left in its budget of 200,000 triangles: something has to go before anything comes.
6. The last look after a won race was not measured on a real graphics card; `REPLAY.on` switches it off.
7. Building the city takes 2 to 2.5 s behind the title since 4a: the search for open edges could be stored as data.
