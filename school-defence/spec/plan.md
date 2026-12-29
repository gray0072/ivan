# School Defence — the work plan

Part of [SPEC.md](../SPEC.md). Built in [super mode](../../docs/super-mode.md): the coordinator starts the sessions of a wave in parallel, merges each as one commit (linear history), checks, goes on. Rules for the agents: [docs/super-mode-rules.md](../docs/super-mode-rules.md). The state column is kept by the coordinator.

**Push (the owner, 2026-12-29):** to `main` when a version is ready, not after every merge. Until then the merges are local commits. Ready means: all 30 days can be played, the run order is clean, the days were played in the browser, the READMEs and the gallery card are in place (session 4a). After that: a push after each finished round of session 5.

| Session | Builds | Owns | Done when | State |
|---|---|---|---|---|
| **1a · Sim** | The rules without a screen: all data tables (posts, zombies, teachers, upgrades; days 1–14), waves, parts, the hero, barricades, lives, posts 1–6 with levels, zombies of days 1–14, the Strongman and the School Bus, the first four teachers, rain, days 7 and 14, progress and stars; the day bot | `constants.js`, `data/` (not the languages), `sim/`, `tools/sim-load.js`, `day-bot.js`, `sim-check.js`, `run-order.sh` | Days 1–14 play in Node, the same seed gives the same day, the bot's three policies behave as SPEC › Testing says | — |
| **1b · Look** | The art style and the first set: yard, school, barricades, the hero (boy, girl), pupils, posts 1–6 with levels, zombies of days 1–9, shots, icons; a sheet to look at them | `art/`, `tools/art-sheet.*` | The sheet and one whole frame of a battle look like one cartoon at phone size | **built**; the last posts, zombies, bosses, teachers are 2c |
| **1c · Shell** | The page, PWA files, languages, prefs, sound engine; start screen with the hero's pick, calendar, briefing with loadout, HUD, bottom bar, post card, pause, results, upgrades, cards — on fixtures | `index.html`, `styles.css`, `core/`, `ui/`, `game.js`, icons, manifest, `data/lang-*.js` | Every screen on a phone and a desktop in three languages, no overlaps | **built**; screens seen only on stand-ins, 2a joins them |
| **2a · Playable** | Joins 1a–1c: `render/`, taps, drag, the loop, effects, sounds, hints of week 1; days 1–14 played by hand | `render/`, `game.js`, `ui/` | A day is won and lost by real taps in the browser; 60 fps target measured with 40 zombies | — |
| **2b · Sim, weeks 3–5** | Posts 7–10, all masteries, zombies of days 17–23, bosses 3–6, the last two teachers, night, days 15–30 with the special days, all upgrades | `sim/`, `data/` | The bot plays all 30 days | — |
| **2c · Art, the rest** | Posts 7–10, masteries, all zombies, six bosses, six teachers, zones, night light, weather | `art/` | The sheet is full | — |
| **3a · Weeks 3–5 on the screen** | Night, the special days, bosses, masteries and new abilities in render, UI and sound; hints; the almanac | `render/`, `ui/` | Days 15–30 by hand | — |
| **3b · Cartoons** | The intro and the ending (SPEC › The cartoons) | `ui/cartoon.js`, `data/cartoons.js`, `art/scenes.js` | Both watched frame by frame in three languages | — |
| **3c · Balance** | The numbers of all 30 days on three difficulties with the bot | `constants.js`, `data/`, `tools/day-bot.js`, `docs/balance.md` | The table of docs/balance.md meets its goals | — |
| **3d · Humour** | SPEC › Humour in three languages: `data/jokes.js`, bubbles, teachers' lines, notes, awards, pause lines, gags of a stumble; a reader's review of every joke in each language | `data/jokes.js`, `core/jokes.js`, `ui/`, `art/` (gags) | Every pool filled in EN, RU, SV; the awards come from real figures | — |
| **4a · Publish** | READMEs × 3, screenshot, showcase GIF, the gallery card, the root docs | READMEs, `tools/showcase-slides.js`, root gallery | `readme-games.js --check` is clean | — |
| **5 · Rounds** | Tests, blind playtests, balance, improvements, from the biggest weakness down | — | see `docs/rounds.md` | — |
