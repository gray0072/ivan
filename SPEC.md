# SPEC

Authoritative developer/AI working spec for this repository. Not end-user documentation — see `README.md` for that.

## Stack

- No build tool, no package manager, no framework. Each project is a self-contained static page.
- HTML5 + CSS3
- Vanilla JavaScript (ES2017+)
- Canvas 2D API for rendering
- Web Audio API for sound effects (synthesized, no audio files)
- Deployment target: GitHub Pages, serving the repository root directly (no build step)

## Overview

A growing gallery of small, self-contained browser games and experiments. Each project lives in its own folder (lowercase, hyphen-separated, e.g. `flight-simulator`) with its own `index.html`, an English `README.md`, a Russian `README_RU.md`, a Swedish `README_SV.md`, and a `screenshot.png` (always showing the English UI). Every game has three difficulty levels (Easy / Medium / Hard), chosen on the start screen and in the restart dialog. The repository root hosts an `index.html` gallery page that links out to every project, plus a screenshot preview for each; a switcher with flags in its top left corner shows it in English, Russian or Swedish (first the browser's language, then the one picked last). The cards go from the newest game to the oldest; every card carries the game's English name (never translated), a description of at most 50 words, one to four tags and, small, its release date (the game's first commit); a row of tags above the cards filters them, and a button at the top right switches the theme between System (the default), Light and Dark. The root READMEs show the same cards (`tools/readme-games.js`).

## Projects

Every project has its own `SPEC.md` inside its folder — that file is the source of truth for the game (idea, rules, controls, difficulty, files). This section only lists the projects.

### flight-simulator

A flying adventure with a story: the new pilot of the Seagull Post and the balloons of Baron Puff. Twelve missions, each with another thing to do in the air (rings, balloons, parcels, a race, fires, thieves, searchlights, fog, a volcano, an escort, an airship, a storm), endless mail, free flight, a workshop. Full spec: [`flight-simulator/SPEC.md`](flight-simulator/SPEC.md).

### fish-frenzy

Top-down eat-and-grow arcade game ("Feeding Frenzy" style): eat smaller fish, avoid bigger ones and jellyfish, grow through five stages up to the Sea King. Full spec: [`fish-frenzy/SPEC.md`](fish-frenzy/SPEC.md).

### fun-training

Training game for school kids: a process runs (a flower dries out, zombies approach a house, a train runs out of rails, a balloon sinks, a campfire burns down, a panda gets hungry) and the player keeps it going by answering tasks in time. Players, per-process progress tracks with stars, boss steps and replays for more coins, per-task-type settings; each player has an animal character to feed, dress and give a room, bought with the coins and diamonds. For TV (remote), desktop and phones. Full spec: [`fun-training/SPEC.md`](fun-training/SPEC.md).

### world-aviation

Cockpit-view flight simulator and airline career (three.js, vendored): it starts with Swedish domestic flights out of Stockholm Arlanda, then Scandinavia, then the whole world region by region (141 real airports, terrain built per flight from world coastline and mountain data). Gate-to-gate flights with pushback, engine start, taxi guidance, a real-forces flight model, an autopilot with NAV/ILS, emergencies worked with QRH checklists, contracts, eighteen real aircraft to lease, a training tree and a flight school of seven short lessons for a beginner — and, at the end, the An-225 Mriya to build again part by part and a flight round the world by the rules of the real records; playable in English, Russian or Swedish. Full spec: [`world-aviation/SPEC.md`](world-aviation/SPEC.md).

### city-builder

Isometric city-building game for kids (a simple SimCity): roads, houses, shops, factories and parks on a random map with a river, a lake and forests; residents, jobs, happiness and taxes; houses that grow into apartment blocks; milestones from Hamlet to Metropolis that unlock new buildings; fires, spring floods and bankruptcy; the city saved in the browser; playable in English, Russian or Swedish. Full spec: [`city-builder/SPEC.md`](city-builder/SPEC.md).

### yacht

The dice game Yacht (Yahtzee, dice poker) by the rules and score sheet of a family's paper game, for 1–10 players on one device: a leather cup and 3D dice on a table of your choice of colour and texture, saved groups of players, statistics, hints on three levels; playable in English, Russian or Swedish. Full spec: [`yacht/SPEC.md`](yacht/SPEC.md).

### wiggle-wars

Turn-based artillery game in the genre of Worms (original simple graphics): two teams of worms on a destructible 2D land over the water, a dozen weapons and tools (bazooka, homing missile, grenades, shotgun, bat, dynamite, mines, air strike, drill, jetpack, teleport, plank), wind, parachuted crates, mines, oil barrels, sudden death with rising water; one against one hot seat on one phone or tablet, against a computer that aims with the game's own physics, or a twelve-mission campaign with three stars each; worms per team, health, weapons, map kind and theme (a low-gravity Moon among them) are set before a match; playable in English, Russian or Swedish. Full spec: [`wiggle-wars/SPEC.md`](wiggle-wars/SPEC.md).

### lift-logic

Programming puzzle game: the player is the brain of a lift and builds its program from Scratch-like blocks (own look, a tap-first editor for phones), then watches a cut-away building live by it — people press the hall and cabin buttons, ride, get impatient and take the stairs; the program only reads what a real lift senses. A deterministic simulation and a block VM (events, threads, the lift's plan); missions with three stars, hints in three steps, an Inspector with "Show me" replays, the Engineer's record, comic lines and a Lift Museum of checked facts; the first chapters are Grandma's House, Maple School, the Grand Sunrise Hotel, St. Hope Hospital, the Glass Tower (several lifts running one program), the Mega Mall, the Eiffel Tower (own blocks with inputs, changing lifts) and the Empire State Building (zones, express trips, SCAN) — 72 missions, more buildings are planned up to a space elevator; playable in English, Russian or Swedish, the progress synced through Google. Full spec: [`lift-logic/SPEC.md`](lift-logic/SPEC.md).

### arlanda-rising

Management and strategy game about running Stockholm Arlanda through its real history, from the pine forest of 1958 to an Arlanda of 2040: an isometric Canvas 2D airport on the real runway geometry (seasons, the sun at 59.65° N, night lights, snow), real airlines in their liveries (simplified drawings), a deterministic headless simulation (flights, stands, turnarounds, check-in queues, snow and ploughs, money, five meters, plan-time construction by the historical master plan, decisions) with a task tray the player works by hand and a duty manager for what is missed; short missions in stages, autosaved every few seconds and resumed exactly, three stars each, balanced by a headless checker with reference strategies; the Office between missions; the automation ladder (teams, managers in pairs, unions and strikes, absence, systems with failures, fallback readiness, IT) with the People screen and the Ops Center; the terminals' shop units with real brands, security lanes, the airlines' tempers, route incentives, rivals and the Offers board, Finance with payback and net present value, Arlanda Express; the border and Schengen, security rules and lanes as a domain, two parallel runways, de-icing, real estate, random events, the green rating and the environmental permit; the storm years (mothballed terminals, furlough or lay-offs and rehiring through the security clearance, freighters, cyber attacks and outages that take every system down) and the future (electric aircraft and charging stands, apron robots, self-driving ploughs, hydrogen, the player's own pier, a final blackout); all eight chapters (1958–2040, 88 missions) playable, Free Play, three Challenge Days, a cloud save through Google; playable in English, Russian or Swedish. Full spec: [`arlanda-rising/SPEC.md`](arlanda-rising/SPEC.md).

### dev-life

Calm idle life strategy about a programmer's life from the first day of university in September 2010 to the 50th birthday in 2042: a deterministic hour-by-hour headless simulation (the 24-hour Weekday / Weekend routine with sliders and presets, meters, body, money, skills and the market by year, the university with exams and the stipend, jobs, offers compared side by side, interviews and reviews, homes with rent and mortgages, the partner, kids, friends, the parents and Byte the cat, illness and burnout with a way back, random event cards and the autopilot's standing answers) under a 2D cut-away home and its places drawn in Canvas 2D by the time of day, the season and the era; speeds ▶ to ▶▶▶ and ⏭; real PC parts up to 2026 bought in a shop and assembled by drag and drop with the Hardware Codex; the real history of the trade (invented after 2026); the yearly birthday report with the wheel of life, the Memoir at 50 and the Life Gallery of finished lives; plain words with term bubbles and a Dictionary; cannot be lost; saved every few seconds and on hide, resumed on the same minute, export / import; playable in English, Russian or Swedish. Full spec: [`dev-life/SPEC.md`](dev-life/SPEC.md).

### sky-hub

Airport economy game in free play, built from an empty field: six countries (Sweden, Norway, Finland, Iceland, Spain, Greece) with their sites (near the capital, coast, island, mountain valley, north), maps generated from a seed; building on a grid as in City Builder (runways, taxiways, aprons, stands C / E / F, towers, roads, land bought) under an isometric Canvas 2D map with the countries' palettes, the real sun and weather; three kinds of terminal (domestic, international, low-cost) in three sizes, each growing on the plot of its large size; a played day per month (flight by flight, with approach, taxi, turnaround and apron vehicles, queues at check-in, security, passports and baggage claim) and a night that books the rest; a task tray by hand, then teams with chiefs, unions and strikes, then systems and integrated systems with licences, IT, breakdowns and drills; real airlines (simplified liveries, tempers from their public business models) with offers and "Who comes if…", real shop chains, the bottleneck line, charges, loans and payback; six ranks from Airfield to World hub, the owner's asks, weather and events by country, debt, bankruptcy and checkpoints; a deterministic headless sim with a bot for the balance; saved every few seconds and resumed on the same minute; playable in English, Russian or Swedish. Full spec: [`sky-hub/SPEC.md`](sky-hub/SPEC.md).

### vesper-drive

An original street racing game in an open city for one player: the port of Vesper with its own story, people, cars, streets, pictures and music. Six districts in different styles and about 100 km of road without loading, a day of 24 minutes with rain, fog, tides and power cuts; seven kinds of race (circuit, sprint, drift, drag, time trial, chase, duel), paid better at night; ten cars with parts, tuning and looks in a 3D garage; the Board, a table of a hundred drivers who race each other without the player. The win: six leaders beaten, number 1 on the Board and one car at 100 % open the Last Lap. Three.js with procedural geometry, textures and sound; the simulation runs in Node, so bots drive every race and play whole careers in the checks. Spec: [vesper-drive/SPEC.md](vesper-drive/SPEC.md).

### starglass

A turn-based strategy for one player in the genre of heroes and castles, with a world, creatures, names, numbers, maps, pictures, texts and music of its own: somebody has stopped the sky, and Ilva Tarn lights the lamps of the plateau again and takes the castles of the Regent. Days on a painted map without visible squares, a lamp's oil as the length of a day, one building a day in the castle, creatures hired by the week, battles of stacks on hexes with a forecast before each; a sky whose phases are known a week ahead, a river that is a road of ice only in the eclipse, a treaty with the people of the wood that depends on the groves left standing, a second map under the ice where a deed below changes the land above, a city under siege with storms announced days before, a sea of islands crossed in folded paper ships until the water falls, a shelf where every find of the campaign stands, a Regent who plays by his own plans. Missions 1 to 6 of a campaign of ten are open to the player; the heroine takes her level, some spells and one piece of gear along. A deterministic headless sim with bots for the balance, everything drawn on Canvas 2D and synthesized; playable in English, Russian or Swedish. Full spec: [`starglass/SPEC.md`](starglass/SPEC.md).

### hill-courier

A physics driving game in the spirit of Hill Climb Racing for a child of 8–12 and an adult: the post of the mountain villages, with real loose cargo in an open bed. The shape of the machine (length, height, wheels, places of the engine and the energy) is free from the start, only parts are unlocked (four engines, tanks and batteries, five kinds of running gear, gadgets), and every road asks for another shape; the pass shares of many random machines are measured so that no shape is good everywhere. Thirty deliveries in six regions, each with an event at its end, and a seeded endless road per region with a ghost of the best try; mailboxes as checkpoints, three stars, hints that never say what to build, a story in letters. An own deterministic rigid-body sim that runs in Node for the bot and the checks, everything drawn on Canvas 2D and synthesized; playable in English, Russian or Swedish. Full spec: [`hill-courier/SPEC.md`](hill-courier/SPEC.md).

### school-defence

A funny lane tower defence for a child of 8–12 and an adult: a town of sleepy zombies walks to a school, and the vaccine will be ready in 30 days; every day is a level on a yard of five lanes. Pupils build ten kinds of posts from school things (levels and two masteries each), a tap on a zombie throws the hero's stone and interrupts what it is doing, six teachers help on a cooldown, twelve kinds of zombies, six bosses, four special days, rain and night; stars buy upgrades that can be taken back. Nobody is killed: zombies are knocked out and cured at the end. Two drawn cartoons, jokes written anew in each language, everything procedural on Canvas 2D, a headless sim with a bot for the balance; playable in English, Russian or Swedish. Full spec: [`school-defence/SPEC.md`](school-defence/SPEC.md).

### kingdoms-of-life

Playable prototype: chapters 1 and 2 (the Ordovician seas; onto land in the Silurian – Devonian), three kingdoms (Arthropods, Sea Dwellers, Microworld), schematic graphics, soft synthesized sounds. An educational turn-based strategy in the style of Heroes of Might and Magic 3 for school grades 4–7: a kingdom of life led through six eras of Earth and their mass extinctions; atoms from the environment become sugar, protein and DNA in the colony's processes, creatures are built from them and evolve adaptations, settle the biomes they can live in and survive the catastrophe that changes those biomes; map finds are molecule blueprints assembled by hand; hex battles where pH and the food chain set the damage; a headless sim with a bot for the balance; playable in English, Russian or Swedish. Full spec: [`kingdoms-of-life/SPEC.md`](kingdoms-of-life/SPEC.md).

## Project structure

```
/
├── index.html              # root gallery page, links to every project
├── chnops/                 # a game idea for later: SPEC.md, SPEC_RU.md only
├── README.md                # repo documentation (English)
├── README_RU.md              # repo documentation (Russian)
├── README_SV.md              # repo documentation (Swedish)
├── SPEC.md                  # this file
├── AGENTS.md                 # instructions for AI coding agents working in this repo
├── CLAUDE.md                 # Claude Code entry point, points to AGENTS.md
├── LICENSE                  # MIT
├── manifest.webmanifest      # PWA manifest of the gallery (icons from assets/)
├── sw.js                    # offline service worker of the gallery (generated by tools/sw-build.js)
├── tools/sw-build.js        # writes every app's offline service worker (sw.js) from tools/sw-template.js: its file list and a version hashed from them
├── tools/pwa-icons.sh        # renders a folder's PWA PNG icons from its SVGs with headless Chrome
├── tools/icons-build.js      # packs each game's arrows, symbols and emoji as drawings (tools/icons/: the engine, the one-colour signs, the Twemoji files)
├── tools/i18n-check.js       # lists the tr() texts a translated game's language tables miss
├── tools/cdp.js              # drives a page in headless Chrome (phone or desktop) from a steps file: screenshots, page errors
├── tools/showcase.js         # remakes a game's docs/showcase.gif: takes the slides of <folder>/tools/showcase-slides.js with tools/cdp.js, one short run each, and joins them
├── tools/showcase-gif.js     # joins screenshots of a game's stages into an animated, cross-faded docs/showcase.gif for its READMEs (plain Node)
├── tools/cloud-mock.js       # for testing a cloud save with tools/cdp.js: the repo over http, a fake Supabase session, a mock of its REST (offline, error, hang, ok)
├── docs/                    # the rules by area, for agents (AGENTS.md links each and sums it up): languages.md, mobile.md, pwa.md (icons, manifest, updates, offline), icons.md (arrows and emoji drawn), code-layout.md, new-project.md, cloud-save.md (rules, recipe, typical mistakes, tests), testing.md
├── .gitattributes            # every text file stored with LF line endings
├── tools/readme-games.js     # writes the games table of the three root READMEs from the gallery's cards and checks them (a description of at most 50 words, one to four tags, a release date on every card, newest first)
├── assets/                  # gallery.css (light and dark colour tokens), gallery-lang.js (the gallery's texts in English, Russian and Swedish: the cards' descriptions, the tag labels), gallery-theme.js (the theme: System by default, Light or Dark, remembered as ivanGallery.theme, loaded in <head>), gallery.js (the language switcher, remembered as ivanGallery.lang; the cards' tags and the filter by tag; the cards' release dates, short in the browser's locale; a card's docs/showcase.gif played on hover or when in view on a touch screen, never offline; picks up a new deploy via update.js; installs every game's offline worker), flag-gb/ru/se.svg (the switcher's flags), icon.svg (favicon + README logo), icon-maskable.svg, PWA PNGs (icon-192/512, icon-maskable-512, apple-touch-icon), social-preview.png (GitHub social preview, og:image), showcase.gif (the animated preview at the top of the root READMEs: every game's screenshot.png as an 800 × 450 slide, `--fade 2`, about 4 MB)
├── flight-simulator/
│   ├── SPEC.md               # the game's own spec
│   ├── index.html           # markup only, links versioned CSS/JS
│   ├── styles.css
│   ├── constants.js, game.js  # every number of the game; the main loop
│   ├── data/                # the islands, the missions, the feathers, the upgrades, the Russian and Swedish texts
│   ├── core/                # events, languages, icons, input, sound engine, settings, updates
│   ├── sim/                 # the simulation without a page: plane, terrain, missions, enemies; sim/steps/: one file for each kind of mission step
│   ├── render/              # the 3D world (three.js)
│   ├── ui/                  # the screens, the HUD, the radio, the sounds, the way through the game
│   ├── flag-gb.svg, flag-ru.svg, flag-se.svg  # the language switcher's flags
│   ├── lib/three.min.js     # three.js, vendored
│   ├── spec/, docs/         # the missions and the code in detail; the map, the showcase, the state of the work
│   ├── tools/               # the bots and the checks (run-order.sh runs them all), screenshots, showcase slides
│   ├── README.md             # project documentation (English, player-facing)
│   ├── README_RU.md           # project documentation (Russian, player-facing)
│   ├── README_SV.md           # project documentation (Swedish, player-facing)
│   ├── icon.svg              # project icon (favicon, READMEs, gallery card)
│   ├── icon-maskable.svg     # full-bleed Android home-screen icon (artwork in the safe circle)
│   ├── icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png  # PWA icons, rendered by tools/pwa-icons.sh
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png        # preview image (English UI) used by the gallery and all READMEs
├── fish-frenzy/
│   ├── SPEC.md               # the game's own spec
│   ├── index.html           # markup only, links versioned CSS/JS
│   ├── styles.css
│   ├── constants.js          # game tuning constants (sizes, speeds, counts, timings, hit shapes)
│   ├── game.js               # main loop: graphics setting, flow between the screens, per-frame update; hands the state to render/render.js
│   ├── data/                 # milestones.js — Sea King / max size milestone texts and record keys
│   ├── core/                 # utils, events (bus from the logic to sounds and messages), audio, input (keyboard, touch joystick/boost zones, fullscreen), quality (Auto graphics), cursor (hidden in fullscreen while still), update (picks up a new deploy)
│   ├── sim/                  # state, fish (stages, growth, sizes, hit shapes), camera, spawn, effects, leaps, jellyfish, gulls, npc (bot brain), player, records, demo (demo-mode pilot)
│   ├── render/               # render.js (canvas, fish, jellyfish, gulls, effects), scenery.js (background)
│   ├── ui/                   # overlay (panels, banner), menu (records table), dialogs (milestone, game over), hud, sounds (game events → sounds), fireworks
│   ├── tools/                # showcase-slides (the slides of docs/showcase.gif, taken by tools/showcase.js)
│   ├── docs/                 # showcase.gif (from a fry to the max-size Sea King, English UI) used by the READMEs
│   ├── README.md
│   ├── README_RU.md
│   ├── icon.svg
│   ├── icon-maskable.svg     # full-bleed Android home-screen icon (artwork in the safe circle)
│   ├── icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png  # PWA icons, rendered by tools/pwa-icons.sh
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── fun-training/
│   ├── SPEC.md               # the game's own spec (screens, rules, files)
│   ├── index.html            # markup only, links versioned CSS/JS
│   ├── styles.css
│   ├── constants.js, progress.js, app.js  # tuning, levels and stars, screens and the main loop
│   ├── core/                 # storage, audio, speech, nav (keyboard / TV-remote focus), quality, cursor (hidden in fullscreen while still), update (picks up a new deploy)
│   ├── ui/                   # stars, lesson, muncher (pause dialog), room
│   ├── tasks/                # task types (tasks.js dispatcher, math.js, scale.js, read.js + words.js)
│   ├── scenes/               # fx.js shared drawing helpers + processes (flower, zombies, railway, balloon, campfire, panda)
│   ├── characters/           # the player's animal characters as SVG (species.js, look.js)
│   ├── items/                # shop: food.js, clothes.js + wear/<slot>.js, furniture.js + room/<slot>.js, shop.js
│   ├── tools/                # showcase-slides (the slides of docs/showcase.gif, taken by tools/showcase.js)
│   ├── docs/                 # showcase.gif (the six scenes, bosses, a level-up and the furnished room, English UI) used by the READMEs
│   ├── README.md
│   ├── README_RU.md
│   ├── icon.svg
│   ├── icon-maskable.svg     # full-bleed Android home-screen icon (artwork in the safe circle)
│   ├── icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png  # PWA icons, rendered by tools/pwa-icons.sh
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── world-aviation/
│   ├── SPEC.md               # the game's own spec
│   ├── index.html            # markup only, links versioned CSS/JS
│   ├── styles.css
│   ├── constants.js, game.js, career.js  # tuning, main loop and phase machine, the career
│   ├── lib/                  # three.min.js — three.js r147 (UMD), supabase.min.js — supabase-js (the cloud save), vendored
│   ├── supabase/             # schema.sql — the cloud save's table (worldaviation_careers, a row per career), run in Supabase
│   ├── core/                 # i18n (the game's language), utils, input, cursor (hidden in fullscreen while still), audio, crowd, fanfare, update (picks up a new deploy), cloud (the cloud save: a Google sign-in per career, sync)
│   ├── data/                 # airports, countries, airlines, emergencies, lessons (the flight school), quizzes, mriya (the An-225's parts), rtw (the routes round the world, the sponsor), lang-ru / lang-sv (translations), geodata (coastlines, mountains)
│   ├── art/                  # flags, landmarks (city symbols), airline emblems, region maps, the Mriya's blueprint, globe (the globe round the world)
│   ├── sim/                  # world (airports, taxiing, weather), terrain, flight dynamics, systems, guidance, taxilimit (taxi speeds), copilot (the first officer taxiing in), lesson (the flight school's lesson under way, the instructor's help), airframe (an aeroplane's shape), collide (collisions with the buildings and the parked aeroplanes), traffic (the other aeroplanes taxiing, taking off and landing), rtw (round the world: the rules, the expedition)
│   ├── render/               # three.js: aircraft models, hangar pictures, the Mriya's hologram, airport3d, apron3d, baggage3d, servicing (the ground crew's ways clear of the wings), cargo3d, ga3d, responders3d, turnaround3d (the ground crew at the arrival stand), salute3d (the water arch home from round the world), followme3d, incident3d (after a collision), traffic3d (the other aeroplanes), landcover, scene3d
│   ├── ui/                   # instruments, cockpit, hud, ui (screens), coach (a lesson's steps in the flight), school (the flight school's screens), filters (board and hangar), title (the title's sky), mriya (the assembly hall), fireworks, rtw (round the world: its screen, the finish, the certificate), incident (after a collision)
│   ├── README.md, README_RU.md, README_SV.md
│   ├── docs/                 # instrument screenshots and showcase.gif (English UI) used by the READMEs
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── city-builder/
│   ├── SPEC.md               # the game's own spec
│   ├── index.html            # markup only, links versioned CSS/JS
│   ├── styles.css
│   ├── constants.js, game.js # tuning, main loop and the flow (menu, play, pause, milestones, bankruptcy, cheats)
│   ├── data/                 # buildings (the toolbar's tools), milestones, lang-ru / lang-sv (translations)
│   ├── core/                 # i18n, utils, events, audio, input (mouse, touch gestures, keys, fullscreen), storage (the saved city, records), cursor, update
│   ├── sim/                  # state, mapgen (the random map), roads, build, city (the monthly life), disasters (fires, floods), traffic
│   ├── art/                  # flag-gb / flag-ru / flag-se.svg (the language switcher)
│   ├── render/               # sprites (procedural isometric drawings), render (camera, ground, depth-sorted objects, effects)
│   ├── ui/                   # screens, hud, toolbar, info (the building card), budget, sounds, fireworks
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── yacht/
│   ├── SPEC.md               # the game's own spec
│   ├── index.html            # markup only, links versioned CSS/JS
│   ├── styles.css
│   ├── constants.js, game.js # tuning, the flow (screens, buttons, keys, saving, cheats)
│   ├── data/                 # rows (the rows of the sheet), lang-ru / lang-sv (translations)
│   ├── core/                 # i18n, utils, events, audio, groups (the saved groups and settings), cursor, update
│   ├── sim/                  # state, scoring, turn (rolling, holding, writing, undo), advisor (the best move), stats
│   ├── art/                  # cup.svg (the leather cup), flag-gb / flag-ru / flag-se.svg (the language switcher)
│   ├── ui/                   # dice (the cup and the 3D dice), table (the score sheet), card, screens, groups (the editor), statsview, tabletop (the table's colour and texture), sounds, fireworks
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── wiggle-wars/
│   ├── SPEC.md               # the game's own spec
│   ├── index.html            # markup only, links versioned CSS/JS
│   ├── styles.css
│   ├── constants.js, game.js # tuning, the flow (menu with the CPU demo, setup, campaign, match, pause, results, cheats)
│   ├── data/                 # weapons, themes (and the map kinds), missions (the campaign), names (worms, team colours), lang-ru / lang-sv (translations)
│   ├── core/                 # i18n, utils, events, audio, input (keys, touch joystick, taps, pinch, mouse, fullscreen), storage (setup, campaign stars), cursor, update
│   ├── sim/                  # state, terrain (the land bitmap), mapgen (the four map kinds), physics (bodies), weapons (shots, explosions), objects (crates, mines, barrels, targets), turn (the turn's phases, Control), match (a new match or mission), ai (the computer)
│   ├── art/                  # weapons (the weapons' pictures), flag-gb / flag-ru / flag-se.svg (the language switcher)
│   ├── render/               # camera, terrainview (the land canvas, craters), backdrop (sky, parallax, water), render (worms, objects, shots, effects, aim)
│   ├── ui/                   # screens, setup (the versus setup), hud, arsenal (the weapon panel), sounds, fireworks
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── lift-logic/
│   ├── SPEC.md               # the game's own spec
│   ├── index.html            # markup only, links versioned CSS/JS
│   ├── styles.css
│   ├── constants.js, game.js, progress.js # tuning, the flow (menu, buildings, mission card, editor, runs, results, pause, cheats), stars and unlocks (and the cloud copy's merge)
│   ├── lib/                  # supabase.min.js — supabase-js (the cloud save), vendored
│   ├── supabase/             # schema.sql — the cloud save's table (liftlogic_progress, a row per account), run in Supabase
│   ├── data/                 # blocks (the language), buildings, lifts, people, missions/ and solutions/ (per building), facts (Museum, concept cards), jokes, lang-ru / lang-sv
│   ├── core/                 # i18n, utils, events, storage, audio (sounds and the lift music), cursor, update, icons, cloud (the cloud save: a Google sign-in, sync)
│   ├── sim/                  # state, building (hall calls), lift (motion, doors, plan), people, sensors, program (blocks tree, text notation, Text view), vm (threads, events), run, stats (stars), inspector
│   ├── art/                  # people, cabins, interiors, buildings (silhouettes, logo), flag-gb / flag-ru / flag-se.svg
│   ├── render/               # view (camera, layout, taps), building (the cut-away building)
│   ├── ui/                   # blockview, editor, palette, slots, runbar, hud, hints (and the guide), textview, results, jokes (and the newspaper), museum, screens, sounds, fireworks
│   ├── tools/                # missions-check (runs every reference solution), texts-check (every text translated), showcase-slides (the slides of docs/showcase.gif, taken by tools/showcase.js)
│   ├── docs/                 # showcase.gif (the buildings from Grandma's House to the Empire State Building, English UI) used by the READMEs
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── arlanda-rising/
│   ├── SPEC.md               # the game's own spec
│   ├── index.html            # markup only, links versioned CSS/JS
│   ├── styles.css
│   ├── constants.js, game.js, progress.js # tuning, the flow (menu, timeline, mission card, play, stage cards, results, Office, cheats, autosave), stars and the campaign
│   ├── data/                 # aircraft, airlines (liveries by era), buildings, masterplan (historical projects), layout (the map: real runway geometry, apron, roads, Märsta), domains, missions/ and strategies/ (per chapter), lang-ru / lang-sv, icons
│   ├── core/                 # utils (money()), events, storage (keys, mission autosave), i18n, settings, audio, input (map gestures), cursor, update, icons
│   ├── sim/                  # state, calendar (the sun), weather, finance, meters, airport, stands, schedule, runways (snow, ploughs, noise), passengers, turnaround, flights, tasks (the tray, the duty manager), construction, summary, plan, ops, goals, missions, actions, sim (the clock), strategy, cheats
│   ├── art/                  # emblems (airline fin art), flag-gb / flag-ru / flag-se.svg
│   ├── render/               # palette, iso (camera, projection), ground (forest, fields, lakes, clearings, Märsta), airport (runway, apron, buildings by stage), aircraft, traffic (aircraft paths, vehicles, people, turnaround bars), sky (light, fog, snow, lamps), map (a frame, taps)
│   ├── ui/                   # text, screens, hud, tray, toolbar, plan (projects, decisions), cards (the flight card), timeline, missioncard, results, office, hints (Kaj, the guiding finger), sounds
│   ├── tools/                # missions-check (plays every mission with its reference strategy, balances the chapter), showcase-slides (the slides of docs/showcase.gif, taken by tools/showcase.js)
│   ├── docs/                 # showcase.gif (the eras from 1958 to 2040, English UI) used by the READMEs
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── dev-life/
│   ├── SPEC.md, spec/*.md    # the game's own spec, split by area (index in SPEC.md › The spec's files)
│   ├── index.html, styles.css, constants.js, game.js # markup with versioned links, styles, tuning, the thin loop
│   ├── data/, core/, sim/, art/, render/, ui/ # the code by role, as listed in dev-life/SPEC.md › Files
│   ├── tools/                # life-bot (headless lives by policy), save-check, terms-check, play-check, sound-check, balance and art sheets
│   ├── docs/                 # look frames and art sheets; showcase.gif (the chapters) for the READMEs
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── kingdoms-of-life/       # playable prototype: chapters 1–2, three kingdoms
│   ├── SPEC.md, SPEC_RU.md, spec/*.md # the game's own spec (English, *_RU.md copies not kept in sync), split by area
│   ├── index.html, styles.css, constants.js, game.js # markup with versioned links, styles, tuning, the thin loop
│   ├── data/                 # atoms, biomes, kingdoms, units, adaptations, skills, processes, buildings, molecules, objects, maps, chapters, atlas, mentors, hints, lang-ru, icons
│   ├── core/                 # utils, rng, events, i18n, storage, settings, input (map gestures, fullscreen), cursor, update, icons
│   ├── sim/                  # state, map, habitat, army, path, leader, economy, processes, colony, blueprints, hex, combat, battleai, instincts, battle, evolution, settlement, hunters, atlas, chapter, save, cheats
│   ├── art/                  # units, leaders, objects, molecules, mentors (schematic, behind one Art API), the language flags
│   ├── render/               # camera, adventure (the map), battle (the hex field)
│   ├── ui/                   # text, windows, mentor, hud, cards, colony, evolution, atlas, results, blueprints, assembly, start, battle
│   ├── tools/                # sim-load, data-, map-, economy-, blueprint-, battle-, evolution-, ui- and newbie-check, the bot, shots and overlap-shots
│   ├── docs/                 # balance.md (the bot's and battle-check's tables)
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── sky-hub/
│   ├── SPEC.md, SPEC_RU.md, spec/*.md # the game's own spec (English), split by area: plan, contracts, the code as built
│   ├── index.html, styles.css, constants.js, game.js # markup with versioned links, styles, tuning, the thin loop
│   ├── data/                 # countries, sites, names, buildings, terminals, ranks, aircraft, airlines, brands, domains, people, asks, events, weather, icons
│   ├── core/                 # utils, events, storage, i18n, settings, audio, input (map gestures), cursor, update, icons
│   ├── sim/                  # state, mapgen, placement, construction, calendar, weather, market, airlines, schedule, flights, runways, stands, turnaround, passengers, terminal, tasks, pace, people, systems, finance, loans, invest, meters, ranks, asks, events, debt, checkpoints, month (the played day and the night), actions, cheats
│   ├── art/                  # landscapes, emblems (airline liveries), brands (shop signs), portraits, the countries' and language flags
│   ├── render/               # palette, iso (camera), ground, scenery, airport, structures, terminals (the 9 terminals), aircraft, vehicles, people, traffic, sky (sun, weather), map
│   ├── ui/                   # screens, newgame, hud, buildbar, placing, tray, cards, terminalcard, mapmodes, airlines, finance, opscenter, people, nightreport, sounds
│   ├── tools/                # sim-files, minimal-airport, mapgen-check, placement-check, day-check, people-check, shots and the art sheet
│   ├── docs/                 # generated map plans and art sheets
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── vesper-drive/
│   ├── SPEC.md, spec/*.md    # the game's own spec: the core, contracts, world, plan
│   ├── index.html, styles.css, constants.js, game.js # markup with versioned links, styles, tuning, the loop and the flow
│   ├── lib/                  # three.js
│   ├── data/                 # city, cars and their shapes, parts, races, rivals, career, finds, story, hints, music, icons, texts, lang-ru / lang-sv
│   ├── core/                 # utils, events, save, i18n, input, sound and music, the city built in a worker
│   ├── sim/                  # city, car, drivers, traffic, races, streets at night, world, the Board, career, story (all runs in Node)
│   ├── render/, ui/          # the city, cars, sky, light, effects and the garage in 3D; the HUD, touch and every screen
│   ├── tools/                # cpu4.sh and run-order.sh (the Node checks), the checks of the screens and the real page in Chrome, tools for pictures
│   ├── docs/                 # super-mode-rules.md, a drawn map and the loops
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── starglass/
│   ├── SPEC.md, spec/*.md    # the game's own spec: the core and index, world, rules, look, code (contracts and recipes), plan
│   ├── index.html, styles.css, battle.css, constants.js, game.js # markup with versioned links, styles, tuning, the entry with the keys and cheats
│   ├── data/                 # terrain, creatures by people, heroes, buildings, spells, artifacts, objects, treaty, missions, maps/ (one file a mission), lang-ru / lang-sv, icons
│   ├── core/                 # utils, rng, events, storage, i18n, settings, the synthesized sound and music, cursor, update, icons
│   ├── sim/                  # state, map building, ways, fog, heroes, castles, economy, sky, treaty, quests, the Regent, battles and their AI, spells/, saves
│   ├── art/, render/, ui/    # the drawings (units/ by people), the ground, map and battle views, the screens, as listed in starglass/spec/code.md
│   ├── tools/                # t.js (every test runs through it), check.js with checks/, the bots and balance tables, tours of the screens in Chrome, showcase-slides
│   ├── docs/                 # super-mode-rules.md; showcase.gif (English UI) used by the READMEs
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── hill-courier/
│   ├── SPEC.md, spec/*.md    # the game's own spec: the core, contracts, world, sim, look, screens, plan
│   ├── index.html, styles.css, constants.js, game.js # markup with versioned links, styles, tuning, the loop and the flow
│   ├── data/                 # parts, cargo, regions, tracks/ (the roads region by region), story, hints, lang-ru / lang-sv, icons
│   ├── core/, sim/, art/, render/, ui/ # the code by role, as listed in hill-courier/SPEC.md
│   ├── tools/                # balance (the pass shares), sim-, feel-, child-, endless-, coins-, gauges-, render-, camera-, sound- and texts-check, flow-check and shots (Chrome), run-order.sh, showcase-slides
│   ├── docs/                 # super-mode-rules.md; showcase.gif (English UI) used by the READMEs
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
├── school-defence/
│   ├── SPEC.md, SPEC_RU.md, spec/*.md # the game's own spec (a Russian copy not kept in sync), the contracts and the plan
│   ├── index.html, styles.css, constants.js, game.js # markup with versioned links, styles, tuning, the loop and the flow
│   ├── data/                 # posts, zombies, teachers, upgrades, days (the 30 days), cartoons, names, jokes, lang-ru / lang-sv, icons
│   ├── core/                 # i18n, utils, events, rng, storage, jokes, audio, input, cursor, update, icons
│   ├── sim/                  # state, day (waves), zombies, bosses, posts, hero, teachers, school, weather, progress
│   ├── art/                  # style, body, yard, school, people, posts, zombies, bosses, shots, weather, sprites (kept frames), scenes (the cartoons), the language flags
│   ├── render/               # view, crowd, marks, light, effects, shows (the bosses' entrances), backdrop
│   ├── ui/                   # dom, start, calendar, briefing, hud, bar, postcard, field (taps), hints, notify, bubbles, results, upgrades, cards, cartoon, sounds
│   ├── tools/                # day-bot (the balance), sim-, texts-, jokes-, overlap-, play-, speed- and sound-check, shots, run-order.sh, showcase-slides (the slides of docs/showcase.gif and screenshot.png)
│   ├── docs/                 # balance.md, rounds.md, super-mode-rules.md; showcase.gif (from the fair to the class photo, English UI) used by the READMEs
│   ├── README.md, README_RU.md, README_SV.md
│   ├── icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   ├── sw.js                # offline service worker (tools/sw-build.js)
│   └── screenshot.png
└── ... (future project folders, same layout)
```

## GitHub Pages deployment

- Repo settings → Pages → **Deploy from a branch** → branch `main`, folder `/ (root)`.
- No build step: every file is served as-is. Pushing to `main` is the entire deploy process.
- All links between pages (root gallery → project folders, project → screenshot) use relative paths so the site works correctly under a subpath (`https://<user>.github.io/<repo>/`).
- Live URL: `https://gray0072.github.io/ivan/`

## Adding a new project

1. Create a new folder at the root named in lowercase kebab-case, e.g. `<name>/` (`flight-simulator`).
2. **Spec first:** write `<name>/SPEC.md` (idea, screens, rules, controls incl. touch, difficulty levels, cheats, files) and agree on it before writing any game code.
3. Put a self-contained `index.html` inside it (plus any assets it needs), implementing the spec.
4. Add a `README.md` (English), a `README_RU.md` (Russian) and a `README_SV.md` (Swedish), each written for players and linking to the other two (same pattern as this repo's root READMEs).
5. Give the game three difficulty levels (Easy / Medium / Hard), selectable on the start screen and in the restart dialog, and a Sound On / Off switch on the start screen and in the pause (see `AGENTS.md`; the whole procedure: `docs/new-project.md`).
6. Add a `screenshot.png` preview image showing the English UI.
7. Make it an installable PWA: `icon-maskable.svg`, the PNGs from `tools/pwa-icons.sh <name>`, a `manifest.webmanifest`, the `<head>` links and its offline `sw.js` from `node tools/sw-build.js <name>` (see `docs/pwa.md`).
8. Add a card for it to the root `index.html` gallery (first: the newest game goes first; English name, at most 50 words, one to four tags, the release date) and run `node tools/readme-games.js` for the tables in the root `README.md` / `README_RU.md` / `README_SV.md`.
9. List it in the `Projects` section above with a one-line summary and a link to its `SPEC.md`.

## Backlog

- [ ] Add more mini-games/experiments to the gallery
- [x] A filter by tag on the root gallery page
- [x] System, Light and Dark themes on the root gallery page
