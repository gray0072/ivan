# Sky Hub — the work plan

Part of [SPEC.md](../SPEC.md). How the game is built session by session (SPEC.md › Work plan), which work runs in parallel and how it stays safe. Updated at the end of every session.

## How a session works

- **The main session is the integrator.** It writes the contracts ([contracts.md](contracts.md)), starts the tracks, merges them, runs the checks, bumps `?v=N`, runs `tools/sw-build.js`, commits and pushes.
- **A track is an agent with a written brief**: the goal, the files it owns, the contracts it builds on, the checks it must pass. Tracks work in the main checkout at the same time (git worktrees fail in this repo: the drive letter's case differs, `D:` vs `d:`), so a track runs no git command that changes state; the integrator commits. A track ends with a short report.
- **At most two tracks at a time** (the user's choice). A session may run its tracks in two rounds when one needs the other's code (round 1: sim ‖ art, round 2: map and UI on top of both).
- **One owner per file.** Every file is listed under exactly one track; the rest is read-only for it. A track that finds a contract wrong does not change it: it works around it with a `// CONTRACT:` note and says so in its report.
- **One headless Chrome at a time** (`tools/cdp.js` holds a lock); sim tracks test in Node only.

## The sessions

### Session 1 — Map and building

| Round | Track | Owns | Builds | Done when |
|---|---|---|---|---|
| 1 | **A · Sim** (Node) | `constants.js`, `data/` (countries, sites, names, buildings, terminals, ranks), `core/` (utils, events, i18n, storage, settings), `sim/` (state, mapgen, placement, construction, finance, calendar, month, actions, cheats), `tools/` (sim-files, minimal-airport, mapgen-check, placement-check), `spec/code.md` | The state, the map generator for 6 countries × their sites, every placement rule, lines, land, runways, terminals on their plots and their growth, building in nights, upkeep, the month clock, the save, the cheats of session 1 | `mapgen-check` passes for every country × site × 50 seeds; `placement-check` passes; a minimal airport is built and saved/loaded headless |
| 1 | **B · Art** (visual) | `render/palette.js`, `render/art.js`, `render/scenery.js`, `render/structures.js`, `render/terminals.js`, `art/landscapes.js`, `art/flag-*.svg`, `icon.svg`, `icon-maskable.svg`, `tools/art-sheet.*`, `docs/art/` | The country palettes, trees and houses by country, hills and mountains, every building of SPEC.md › What can be built, the 9 terminals with their reserve and their growth, construction stages, the country pictures for the New game cards, the icon | Review sheets in `docs/art/` show everything at two zooms, by day and night, no page errors |
| 2 | **C · Map and UI** (visual) | `index.html`, `styles.css`, `game.js`, `core/` (input, cursor, update, audio, icons), `data/icons.js`, `render/` (iso, ground, airport, map), `ui/` (screens, newgame, hud, buildbar, cards, sounds), `tools/shots.js` | The isometric map with the country palettes, the start screen, New game in four steps, the HUD, the build bar with tabs, the ghost, lines by drag, the building card with Expand / Demolish, the night summary line, phone and desktop | A minimal airport is built by hand on a phone and a desktop in headless Chrome; screenshots; no page errors |

### Session 2 — Flights and passengers
Planned after session 1: the played day and the night, pace, flights, the turnaround, the task tray, check-in, security, passports, baggage, the 9 terminals at work, charges, shops, the market and bottlenecks, airlines with offers. **Also loans (Take / Repay)**, moved here from session 4: on Hard the minimal airport (≈ 228 M) costs more than the start budget (225 M) and the small low-cost terminal opens only at rank 2, so Hard starts with a loan, as SPEC.md › Starting budget says.

Session 1 decisions (track A, see code.md): the start budget is multiplied by the country's price level (Norway, Iceland × 1.2), paving and land prices per tile, a runway's safety strip must be owned land, the night closes the books before construction moves on.

| Round | Track | Owns | Builds |
|---|---|---|---|
| 1 | **Art** (visual, started while session 1 · C ran) | `render/aircraft.js`, `render/vehicles.js`, `render/people.js`, `art/emblems.js`, `art/brands.js`, `tools/art-sheet*`, `docs/art/` | The 15 aircraft types in liveries at any heading, the apron vehicles and the jet bridge, people, fin emblems, shop signs (contracts § 6) |
| 1 | **A · Sim** (Node) | `data/` (aircraft, airlines, brands, domains), `sim/` (market, airlines, schedule, flights, runways, stands, turnaround, passengers, terminal, tasks, pace, meters, loans; changes to month, finance, actions, cheats, state), `constants.js` (sim sections), `tools/day-check.js`, `spec/code.md` | The played day flight by flight, the night, the pace, the tray, queues, charges and shops, the market with its bottleneck line, airline offers, loans |
| 2 | **C · Map and UI** (visual) | `index.html`, `styles.css`, `game.js`, `render/` (airport, map, traffic), `ui/` (tray, airlines, finance, terminal card, nightreport…) | Aircraft and vehicles moving on the map, crowds, the tray with deadline rings, drag a plane to a stand, the Airlines screen with offers and "Who comes if…", the Finance screen with income lines and loans, the terminal's card with counters and lanes |

### Session 3 — People and automation

| Round | Track | Owns | Builds |
|---|---|---|---|
| 0 | **Art** (done early, alongside session 2) | `art/portraits.js`, `render/sky.js` | Portraits by role and mood (contracts § 8); the weather layer for session 4 |
| 1 | **A · Sim** (Node, alongside session 2 · C) | `data/` (domains, people), `sim/` (people, systems; changes to tasks, turnaround, terminal, finance, month, actions, cheats), `tools/people-check.js`, `spec/code.md` | The service ladder: hands → teams with chiefs → systems → integrated; morale, fatigue, skill, sick leave, strikes, holidays, union talks, vetting; systems' price, licences, IT staff, breakdowns, drill (выучка), fire or retrain; payback |
| 2 | **C · UI** | `ui/` (opscenter, people), Finance tabs, HUD, `game.js` | The Ops centre, the Departments, chief candidates in pairs with portraits, union talks, the system cards with payback |
### Session 4 — Growth

| Round | Track | Owns | Builds |
|---|---|---|---|
| 1 | **A · Sim and balance** (Node, alongside session 2 · C) | `data/` (asks, events, weather), `sim/` (ranks, asks, events, weather, invest, checkpoints; changes to the rest), `tools/` (bot, policy, balance), `docs/balance.md`, `spec/code.md` | Ranks by passengers with unlocks, the owner's asks, weather and events by country and month (snow, ice, fog, crosswind, heat, strikes, ash…) with their tray tasks, the remaining meters, bankruptcy and checkpoints, investment payback, the bot-director and the balance report |
| 2 | **C · UI** | `ui/` (development, ranks, asks, checkpoints, bankruptcy), weather on the map | The Development screen, the new-rank card with the local newspaper, the owner's ask line, the bankruptcy screen, checkpoints in the pause, the weather layer |
| 2 | **A2 · Balance** (Node, alongside C) | `data/`, `sim/`, `tools/` (bot, policy, balance, checks), `docs/balance.md`, `spec/code.md`, `constants.js` (sim sections) | Closes the misses of the first balance report (docs/balance.md): rank 6 reachable, never-hires stuck, every terminal kind best somewhere, Iceland's remote sites, peaks of hands |

Session 4 · A decisions (accepted by the integrator): the loan limit is 40 % of the airport's value plus 24 months of earnings; energy is a cost line (`ENERGY_PER_PAXHOUR` 500); a bigger tower handles 1.5× flights; a happy airline grows 12 % a month up to its kind's maximum, moves between terminals or splits over two; after a day when more than 10 % of the tray went to the duty officer, no airline grows and none makes an offer; the people check's "≤ 5 tasks" rule skips strike months.

Session 4 · A2 decisions (balance, now in SPEC): rank 6 at 30 M (Copenhagen, Oslo, Arlanda size), the third runway at rank 5; the loan lends 48 months of earnings and Hard borrows like Medium; airlines judge the duty officer's averaged share of the day's work (above 5 % none grows, above 3 % none new); a boarding-call task; per-terminal baggage capacity; a public-service grant for remote sites; one random breakdown at a time. Remaining misses (first flight 4.7 min, rank 6 median 5.8 h on 15/30 games, hands peak median 12) are explained in docs/balance.md.
### Session 5 — Finish

| Round | Track | Owns | Builds |
|---|---|---|---|
| 1 | **Translations** (alongside session 4 · A2) | `data/lang-ru.js`, `data/lang-sv.js`, i18n fixes in `ui/`, `core/i18n.js` | RU and SV for every text, plural forms, `trIn` for words with two meanings |
| 2 | **Polish** | `ui/`, `game.js`, `core/audio.js`, `ui/hints.js` | The audit against SPEC, How to play, first-game hints, the pace in the pause, sound polish |
| 2 | **Docs** (early) | READMEs ×3, the gallery card, root READMEs and SPEC | Written while session 4 ran; committed with the screenshot |
| 3 | **Showcase** | `screenshot.png`, `docs/showcase.gif`, `tools/showcase-slides.js` | The English screenshot and the GIF of the airport growing |
