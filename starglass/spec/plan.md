# Plan

| Session | What | State |
|---|---|---|
| 0 | spec, skeleton, test wrapper | done |
| 1a | the ground and the map view: MapBuild, ground chunks, objects' art, camera, trail, mission 1's map, grid-check | done; the owner likes the picture |
| 1b | battle: units' data, rules, AI, battle screen, the art of the Observatory and the Regency | done |
| 1c | adventure and economy without a screen: world, path, heroes, castle, economy, Regent, save, the bot | done |
| 1d | the screens: start, briefing, HUD, castle, hero, dialogs, result; everything joined into a playable mission 1 | done |
| 1g | sound and music, icons, manifest | done; the owner judges the sound by ear; `sw.js` and `AppUpdate.watch` with the first release |
| 1f | the balance of mission 1 on the real map, creatures and battle | done |
| 1h | the first defence on Easy, defence led by hand, Medium, quicker paths | done |
| 1e | EN/RU/SV, READMEs, touch; the first playable version → push to the branch with 3–5 screenshots | done; the push is the coordinator's |
| 2a | mission 2, The Frozen Road: the map, the river that ices over, the spells, a second hero | done |
| 2b | mission 2 on the screens, its balance, three languages | |
| 3a | mission 3, The Forest Treaty: the map, the Rootfolk, quests, two castles of the Regent | |
| 3b | mission 3 on the screens, its balance, three languages | |
| 4 | mission 4: the Underside, links | |
| 5–10 | missions 5–10, one session each, two at a time | |
| 11+ | rounds of independent review and improvement (super mode) until the owner stops it | |

## Decisions of the owner
- 2026-12-30: publish to `main` only when the owner says so; push checked playable versions to `starglass-super`, each with 3–5 screenshots.
- At most 4 agents at once; at most 8 CPUs in all, at most 4 for tests; every test without sound.
- The map must not show squares. One screen of the map is shown to the owner before other maps are made.
- 2026-12-30: the owner approved the look of the map (mission 1) and asked for the maps of missions 2 and 3.
- Easy for a child of about 10, Hard for an experienced player. Name and folder: Starglass, `starglass/`.

## As built
- **1c** The adventure and the economy without a screen (`spec/code.md` › The adventure as built), four checks, the bot. Left: 21 of 36 artifacts, spells of levels 2–4, portals, links and scripts, creatures of the peoples for hire (`G.missing`), Russian and Swedish texts (1e).
- **1a** The ground painted pixel by pixel from a fine ground (`render/paint.js`), chunks in slices, both castles, 7 workings, 3 dwellings, piles and places, Ilva and other heroes, a captain, camera, trail, ring, walk, fog, small map function, mission 1's map, checks `grid`, `seams`, `map-m1`. Left: the owner's word on the look; dwellings of the other peoples (they show the stump); the frame time on a real phone.
- **1b (battle).** 24 creatures (14 + 7 + Moss Hedgehog, Cinder Newt, Hollow Moth) with data, abilities and drawings; six spells; rules, AI, sieges, Tactics; the battle screen for mouse and touch with undo, auto, three speeds. Measured at equal gold: every creature within 18 % of even on average, upgrades worth ×1.29–1.49, the AI beats a random player 98 %, the biggest-hit player 74 %. Checks: `battle-rules`, `battle-ai`, `battle-balance`. Left: ransom, a better AI for sieges, walls on a meadow still wear snow.
- **1g** 65 synthesized effects, seven generated pieces (dawn, noon, eclipse, castle, battle, win, loss), the engine, events → sounds, icon, manifest; checks `sound`, `music`, `sounds-events`. Left: the owner's ear; a music piece for the Underside (session 4); the cost on a real phone.
- **1d** All screens in our own layout, the plateau of Vesper Height with 17 painted sites that light up, HUD, hints, cheats, saves; mission 1 is playable from the title to the win. Checks `ui-text`, tools `ui-tour` and `ui-play`. Left: Russian and Swedish (1e); the fps on a real phone; the ground of a chunk shows coarse for a moment on a slow computer.
- **1f** The balance of mission 1, 40 seeds a row (won, median day): careful Easy 100 % (20), Medium 83 % (31), Hard 45 % (46); careless Easy 100 % (17), Medium 18 % (27), Hard 0 %. Stronger guards at the workings and the two ways, a Regent who keeps a garrison and pays his troops before more captains, Hard ×1.5 for him, the home land left alone before the first attack day, the creatures' worst pairs brought from 60 to 41 points, a repaired careful bot, `bot-table`, `bot-log`, the check `balance-m1`. Left: Medium is only just above its goal (75–90 % by the seeds); Easy is over in 17–20 days; Moss Hedgehog against Lamplighter is still the most one-sided pair; the bot never uses the Sky Dial; no person has played it yet.
- **1h** Orders of a mission to the Regent (`sim/orders.js`) and the first one: on Easy a new captain comes to Vesper Height on day 12 for a fee, told on day 9; the castle can never be lost to him, an untouched garrison holds every time, an empty gate costs 400 gold. Defences played through the real screens (`tools/ui-defend.js`); losses of workings and castles are now told, plans that did not change are no longer news, an old level offer never holds a full skill. Medium: his first attack from day 16 instead of 14; careful wins 87 % of 300 games on unused seeds, careless 22 % of 100. Before it was 86 % of 300 games: the 75–83 % of earlier sessions were too few seeds, and the gain is inside the noise (on seeds 301–500 alone day 16 gave 87 %, day 14 80 %). Judge Medium by 200 seeds or more. `Path.flood` five times as quick. Ground of the day (`World.costOn`) and two castles of the Regent for missions 2 and 3. Left: two captains' news in one evening show only the last line (ui/); a hero who defends is asked for no retreat; no person has played the raid yet.
- **2a** Mission 2's map (64 × 64, 60 things, two dry ways and one over the ice, an islet only the ice reaches), ground that hangs on the sky with ways over days, the thaw, ice posts and Yrsa's lodge, villages, toll houses, 17 spells of steps 1 and 2 (15 for battle, 2 for the map) with rules, AI and pictures, six artifacts, the river freezing in sight. Checks `map-m2`, `river`, more in `battle-rules`. First figures, 4 seeds a row (won, median day): careful Easy 100 % (19), Medium 100 % (38), Hard 0 %; careless Easy 100 % (19), Medium 50 % (23), Hard 0 %. Left for 2b: buttons for the two map spells, the evening warning, texts of the new places in the windows, the languages, the balance (Hard is lost early, careless Medium wins too often), sounds of their own for the new effects.
- **1e** Russian and Swedish for every text with glossaries and the check `lang`; one message line instead of three; the castle's tabs with signs and a Build tab that says what is worth doing when all stands; the offline worker, proven without a server; hidden pages; three READMEs. Ten days played on a phone in Russian as a child would, the worst places mended: a card that covered the place to tap a second time, "Show" that did not show, "a working" without a picture, a first battle without a word of what to do, "his plans" without saying whose. The news of a night in one window, a window for a lost castle. Left: Swedish read by a Swede; the fps on a real phone; a chunk not painted yet shows hard blocks for a moment (`Ground.small`).
- **Release 1** Five artifacts lie on mission 1's map (there were none, so the Gear tab stayed empty). The first one decides much: at the ford (24, 43) the careless player won Medium 83 %, because it opened the ford early; by the quarry (9, 44) he stays near the goal. Check a new thing in the home valley with `bot-table` (40 seeds) before it stays.
