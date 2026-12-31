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
| 3a | Drag, chase, duel, time trial, own routes, street names | | - |
| 3b | Tide and Low Road, power cuts, weather | | - |
| 2f | **Story as data and rules**: `data/story.js`, `data/hints.js`, `sim/story.js`, the hiding places of nine parts and nine tapes in the city | `tools/story-check.js` | done |
| 3c | Story on the screen: six leaders, tapes, Viggo's car, the Last Lap, ending | | done |
| 3d | Look 2: district landmarks, crowds, effects, replays / photo mode | | - |
| R2 | **Release 2**: the whole game | a bot reaches the end; 6–9 h | done 2026-12-31, together with R1 |
| 4a | **Safe roads and better bots**: steps and gaps without a barrier, bad drivers all over the city, rivals beside the player | tables before and after | run |
| 4b | **Review round 1**: an independent look at the whole game, findings by value | report | done |
| 5a | **Findings of review 1**: the first win, headlights, chases, money at the end, parts one can feel, phone upright, texts | the figures of the review again | run |
| 5b | **A city that is fun by itself**: a score for driving, boards, people, night traffic, small surprises | five minutes of free driving before and after | run |
| 5c | **Ghosts and "my car"**: a ghost in every trial, stickers, a number, a name plate, a photo mode | | - |
| 4+ | Rounds of review and improvement until the owner stops | | - |
