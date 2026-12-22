# 9. Technical: controls, difficulty, code, plan

> Part of [SPEC.md](../SPEC.md). A Russian copy: [tech_RU.md](tech_RU.md) (not kept in sync).

## Controls

- **Touch** (a phone in landscape): a tap on a tile shows the path and what it costs, a second tap goes. A tap on a Leader, a colony or an object opens its card. A drag moves the map, two fingers pan and zoom. A long press gives a hint about an object or a biome.
- **Buttons at the bottom:** End day, Next Leader, Blueprints, Atlas, Threat map, menu. The Start button turns on fullscreen on a phone.
- **The menu** has the science mode (Basic / Advanced), saved in `kingdomsOfLife.settings.v1`.
- **Battle:** a tap on a green hex marks it, a second tap swims there; a tap on an enemy shows the damage forecast with its reasons, a second tap (or Attack) strikes. The side to strike from depends on which part of the enemy was tapped. Buttons: the instincts (with their Sugar), Wait, Defend, Auto battle, Retreat (asks first). In battle Space / Enter do nothing.
- **Molecule assembly:** balls are dragged onto places; a tap on a ball puts it into all matching places.
- **Computer:** the mouse works as touch, the wheel zooms, the arrows move the map. Keys work by position on the keyboard and also in the Russian layout: **E** end day, **H** next Leader, **B** blueprints, **A** atlas, **T** threat map, **Esc** back / pause. In battle: **W** wait, **D** defend, **I** instinct, **Q** auto battle. In dialogs Space / Enter press the safe button and never one that spends resources ([docs/game-ui.md](../../docs/game-ui.md), rule 10).

## Difficulty

| | Easy | Medium | Hard |
|---|---|---|---|
| Days before the catastrophe (chapter 1) | 56 | 42 | 42 |
| Biomes with life needed (K) | 2 | 3 | 3 |
| Neutrals' strength | × 0.7 | × 1 | × 1.2 |
| Starting atoms and molecules | × 1.5 | × 1 | × 0.7 |
| Hunters on the map | 1 | 2 | 2 |
| Undo the Leader's last move (until it reveals something new or starts a battle) | yes | yes | no |

The difficulty is chosen on the start screen, in "New game" and on the chapter result screen (the current one is preselected). The choice is remembered (`kingdomsOfLife.difficulty`). The **science mode** (Basic / Advanced, [learning.md](learning.md)) is a separate setting and does not depend on the difficulty.

## Sound

The prototype has no sounds, but the place for them is there from the start. The logic reports events (`core/events.js`), the file `ui/sounds.js` will subscribe to them, and all sounds will go through one shared volume control (`core/audio.js`). The **Sound On / Off** switch (`kingdomsOfLife.sound`) comes with the first sounds.

## Cheats

Keyboard only, Shift + key, only on a page with `?cheats`. Each cheat shows a banner and marks the game as cheated: the stars and records of such a game do not count.

| Keys | What it does |
|---|---|
| `Shift+R` | +100 C, +30 N, +10 P, +50 Sugar, +50 Protein, +20 DNA |
| `Shift+W` | next week |
| `Shift+C` | catastrophe now (then the result) |
| `Shift+V` | win the current battle |
| `Shift+L` | +1 Leader level |
| `Shift+M` | reveal the whole map |
| `Shift+B` | build everything in the capital, each building at its top level |
| `Shift+Y` | assemble every known blueprint for free (an artifact molecule goes to the store) |
| `Shift+K` | all blueprints of the chapter |
| `Shift+O` | +2 % planet O₂ |
| `Shift+A` | the whole atlas |
| `Shift+1…6` | start chapter N (the prototype: Shift+1 restarts chapter 1 on the same kingdom and difficulty, 2–6 answer "in a later version") |

## Saving

- Keys: `kingdomsOfLife.game.v1` (the current game), `kingdomsOfLife.checkpoints.v1` (the start of each week and chapter), `kingdomsOfLife.progress.v1` (stars, atlas, completed chapters), `kingdomsOfLife.settings.v1` (science mode, mentor, hints), `kingdomsOfLife.difficulty`, `kingdomsOfLife.sound`, `kingdomsOfLife.lang`. All keys start with `kingdomsOfLife.`.
- The game saves after every day, after every action in a battle (the battle itself is `G.battle`, so a game closed mid-battle goes on from the same turn), on minimising and on closing. A game opened again shows **Continue**.
- Cloud saving comes later, per [docs/cloud-save.md](../../docs/cloud-save.md).

## Languages, app, graphics

- **Languages:** English (primary) and Russian from the prototype; Swedish later. All texts go through `tr()`, the tables `data/lang-ru.js` (at once) and `data/lang-sv.js` (later). The switcher **EN · RU · SV** (SV comes with Swedish). Formulas are not translated. Species names are translated (as in school books). Run `node tools/i18n-check.js kingdoms-of-life` before every commit ([docs/languages.md](../../docs/languages.md)).
- **App:** a PWA that works offline (`manifest.webmanifest` with the `id` `/ivan/kingdoms-of-life/`, icons, `sw.js` from `tools/sw-build.js`, `update.js`).
- **Prototype graphics — schematic:**
  - the map seen from above, tiles in the biome's colour;
  - a Leader is a flag with the kingdom's emblem;
  - a creature is a simple silhouette by body type (cell, segmented, shell, fish, starfish) with a pH dot, its level digit and the number in the stack;
  - molecules are ball models in the standard atom colours;
  - objects are icons.

  All drawings live in `art/` behind one API (`Art.unit(id, ctx, x, y, size)`, `Art.molecule(id, ctx, …)`), so they can later be replaced with real ones without touching `render/` and `sim/`.
- **Performance:** the target phone is the Poco X3 Pro. The game is turn-based, so a frame is drawn only when something changes: a path, a battle animation, a map pan, a dragged ball. At rest no frames are drawn. Map layers (ground, fog, objects) are cached in offscreen canvases.
- **Phone and tablet:** landscape first; the battle field and the assembly screen fit fully on 844 × 390; the hit area of every button is at least 40 px.

## Code and files

The project is self-contained. Layout per [docs/code-layout.md](../../docs/code-layout.md): data is separate from code; the logic (`sim/`) does not draw and reports events, so a battle and a whole chapter can run in Node without a browser, for the checks and the bot.

```
kingdoms-of-life/
├── SPEC.md, SPEC_RU.md (Russian copy), spec/*.md (and *_RU.md copies), index.html, styles.css, constants.js, game.js
├── data/    atoms.js (C H O N P S: ball colour, valence, fact), molecules.js (formula, model, blocks, price, what it
│            opens or which bonus), processes.js (recipes), biomes.js (conditions, light, movement), kingdoms.js (trait,
│            instincts, Leader names), units.js (forms, variants, tolerates, link, pH, O₂, era), adaptations.js,
│            skills.js, buildings.js, objects.js, neutrals.js, chapters.js (era, biomes before and after the catastrophe,
│            countdown, K, Master of the Era, hunters), maps/ch1.js, atlas.js, hints.js, mentors.js, lang-ru.js, icons.js
├── core/    utils.js, rng.js (seeded randomness), events.js, storage.js, i18n.js, settings.js, audio.js, input.js
│            (tap, drag, pinch), update.js, icons.js
├── sim/     state.js, map.js (tiles, biomes, fog), path.js, leader.js, levels.js, colony.js, processes.js (atoms →
│            molecules, planet O₂), settlement.js, habitat.js (who can live where), evolution.js (forms, variants,
│            mutation of the week), molecules.js (blueprints, assembly check), economy.js (day, week, growth),
│            objects.js, hunters.js, hex.js (the battle field's grid), battle.js, combat.js (damage, pH, food
│            chain), battleai.js, instincts.js,
│            chapter.js (countdown, catastrophe, result), atlas.js, save.js, cheats.js
├── art/     units.js, leaders.js, molecules.js (ball models), objects.js, colony.js, mentors.js (the mentors' portraits)
├── render/  camera.js, adventure.js (map, fog, path, threat), battle.js
├── ui/      text.js, screens.js (start, Earth, kingdom choice), hud.js, colony.js, leader.js, blueprints.js,
│            assembly.js (molecule assembly), battle.js, atlas.js, results.js, mentor.js, dialogs.js, sounds.js
├── tools/   data-check.js, economy-check.js, battle-check.js, blueprint-check.js, evolution-check.js, map-check.js,
│            ui-check.js, newbie-check.js, bot.js, shots.js, overlap-shots.js, sim-load.js
├── docs/    balance.md (the bot's report)
├── README.md, README_RU.md, README_SV.md, icon.svg, icon-maskable.svg, PNG, manifest.webmanifest, sw.js, screenshot.png
```

## Checks

| Tool | What it checks |
|---|---|
| `tools/data-check.js` | every formula and equation is balanced; the number of atoms in a molecule model equals its formula; each blueprint's assembly layout: every atom's bonds (inside its block, the links between blocks, the free chain bonds) equal its valence, the places add up to the formula, at most 16 atom and block places, the valences of one molecule's atoms are distinct (so the Advanced mode has one answer); a process recipe matches the formula's proportions; no creature appears before its era; every base form has its developed form and back; the DNA prices of evolution (`EVO_COST`: a first and a second price for levels 1–5, the second = round(first × 1.5), rising with the level); a developed form costs about its base × `DEV_COST_MULT`, keeps the base's tolerances, and its environment variant adds a new one of its chapter; in every kingdom levels 1–2 give ❄ and ⬇, and one form can get ⬇ ◌ (after the catastrophe all biomes are reachable); every creature, molecule and concept has an atlas card; every text has a Russian translation |
| `tools/battle-check.js` | the battle rules one by one (turn order, damage and its multipliers, pH, the food chain, retaliation, shooting, the guard and the end of a battle); 2000 random battles (`--n N`) that all end; the auto battle and the quick battle give the same result, also with a save and load every 7 turns; every instinct and its refusals; the Microworld's traits (the virus, eating whole, a cyst, Division in a garrison, Stentor, a stromatolite's bacteria and Sugar, decomposers' snow, their atlas cards); Marine Snow, experience, the revived, a defeat; the chapter-1 table: each guard against the starting army of the three kingdoms (wins, losses, the estimate ratio), the near guards clearly weaker, the ratio rising near → middle → far → equator, the far equator guard and the boss never beaten at the start, the way Upwelling → hire → DNA blueprint won. `--md` writes the table into `docs/balance.md`, `--quiet` prints only failures |
| `tools/map-check.js` | prints each map as ASCII; every passable tile is reachable from the capital; the rim is rock; one thing a tile, all on water; every biome has a settlement site; a source of C, N and P, a C source near the capital; guards stand next to what they guard; the Lair holds the boss; warns about objects shut behind neutrals at the start (later: enough tolerable biomes to reach K + 1) |
| `tools/economy-check.js` | plays the capital for 42 days on each difficulty (glycine on day 1, the Upwelling on day 2, the DNA link blueprint on day 3; `--lime` adds the Limestone Rock): assembles blueprints as their atoms come, builds the garden, the factory and the vault as soon as possible, then the next building, hires everything; prints per week the stock, O₂, what was made, what was short, the buildings, the army; fails when on Medium the first DNA comes after day 8 or a molecule of the chain is never made. It stops where the catastrophe ends the chapter (Hard on day 35). Run it after changing a price, a capacity, the income or the starting stock |
| `tools/blueprint-check.js` | every blueprint assembled from empty in the Basic and the Advanced mode through the functions of the assembly screen (a second tap on each tray piece, picking atoms by their bonds, tapping each place); every wrong piece on every place refused with an explanation that has a Russian text; paying exactly the cost; the refusals (not found, short of atoms, unfinished, twice); artifacts on the Leader and in the store, never two of the same, at most 4, take off / put on, `leaderBonus` |
| `tools/evolution-check.js` | evolving: the prices of the first and the second variant, the refusals (DNA short with the way to DNA, the Nest not built, open already, a form of a later era), the Nest raises only the developed form, Genetics, the mutation of the week (from week 2, half the price); who can live where: the way through a biome the army cannot live in costs more, `wayToLive`, settling and its refusals, the survival counter changes when a tolerant stack is added; the hunters: the same game gives the same moves, the drawn plan is the night's move, a hunter takes a source and guards it, a raid on a weak settlement destroys it and a strong garrison beats the hunter, a Leader next to a hunter is safe and one on its way is attacked; a careful scripted player on Medium for the three kingdoms, weeks 1–6 (it fights only battles the estimate always wins, steps off a strong hunter's way at night, evolves the cold variant of the lowest level that has one — level 1, the Microworld's level 2 — and settles the Cold Sea): no battle lost to a hunter, a settlement at the end. `--seeds N` (default 6), `--log`, `--debug` |
| `tools/bot.js` | plays chapter 1 to its end without a browser, the three kingdoms (`--kingdom micro` one of them), every difficulty, 24 seeds (`--seeds N`, `--quick` 6) on worker threads, with four profiles: good (decent played with more care, session 6a), decent (the plan of a thinking player: the chain, the Exchange, the near guards, then for each biome that stays and has no life an environment variant, settlers and a settlement; sure and cheap battles only, never on currents, steps off a hunter's way), lazy (the same without evolving) and passive (never settles nor evolves). Prints the table: win rate, stars, biomes / K, the first DNA day, settlements (lost to hunters), battles won / lost, what the catastrophe left. Fails when a passive player wins or the decent one loses Easy; the goals for Medium (most seeds) and Hard (sometimes) are printed as NOTE lines while missed. `--md` writes its section of `docs/balance.md` (below the battle-check table, which keeps it), `--only arthropods:medium:decent`, `--log`, `--tweak "code"` (a balance change tried without editing the data) |
| `tools/shots.js` | screenshots of the screens at 873 × 393 (the Poco X3 Pro in landscape), in English and Russian, through `tools/cdp.js` ([docs/testing.md](../../docs/testing.md)): the start, the map, the cards, the colony window in six states (start, a few buildings, scrolled, short of Sugar, everything built with O₂ too low, Advanced), the molecule card, the O₂ card, the menu; the blueprint pop-up on the map, the Blueprint Book (at the start, with every blueprint), the assembly screen (empty, half filled, a wrong piece, Basic and Advanced, finished by a real touch drag, ATP and chitin from blocks, an artifact assembled, Vitamin A), the Leader card with four molecules; the battle (the confirm card, the field at the start, a swim marked by a real tap, an instinct refused for want of Sugar, the auto battle mid-way, the result of a win, the skill choice, the attack preview with its pH reason, the result of a quick battle lost); session 5a: the Nests with their Evolution buttons, the evolution panel (top, bottom, after opening a variant), the Nests after it, a path into the Cold Sea with its warning toast, the settlement site's card and the settlement window, the survival counter in the HUD and its list, the week-2 pop-up with the mutation of the week, a hunter on the map with its way and tag, its card, a forced hunter battle, a raid's toast; session 5b (the hints are off in the older parts): the mentor's welcome hint, the tutorial line of day 1, the menu with the hints switch, the atlas and a card, the warning 7 days before the catastrophe, the catastrophe screen and the result of a loss (top, bottom), three settlements that live on: the catastrophe screen and the result of a win with two stars, the Earth screen, the start screen after the chapter; session 6b: the start with the Microworld chosen, its map, Nests and evolution panel, an amoeba's attack preview (it swallows weak prey whole), a won quick battle with the decomposers' Marine Snow, its atlas cards (a creature, Microorganisms, the virus), its Leader card |
| `tools/ui-check.js` | reads the code (no browser): every `UI.open` name has its view and every view is opened somewhere; every refusal's `go.kind` (sim/ and ui/) is handled by `ColonyUI.go` and has a button label; the texts of `index.html` (`data-i18n`), `trIn` and the views' `why:` lines are in `data/lang-ru.js` (the literal texts passed to `tr` stay with `tools/i18n-check.js`); every `data-default` button (pressed by Space / Enter) is safe (close, OK, continue, the result, the Earth screen, play; the battle only when it is forced, restart only with no checkpoint); no font glyph drawn as an icon (CSS `content`, `fillText`, `<option>`); every asset link in `index.html` has `?v=N` and its file exists |
| `tools/newbie-check.js` | a newcomer's first days on Medium for each kingdom, in Node with the UI files on a stub DOM: the colony window's first best action, every refusal of days 1–7 leads somewhere (its way out, followed up to 4 steps, never in a circle), the safe Space / Enter default of each rendered window, the tutorial line has a possible target, no day with nothing to do; the newcomer follows the tutorial, then the colony's best action, then the nearest find for 14 days (`--seed N`, `--log`) |
| `tools/overlap-shots.js` | a `tools/cdp.js` steps file: every screen (start, hint, tutorial, map with toasts, colony top / bottom / Nests / a warning, evolution, the Blueprint Book, the assembly in both modes, Leader, settlement site and window, the threat card, the battle and its result, the week's pop-up, menu, atlas and a card, the catastrophe, the result, the Earth screen, the start with a saved game) at 873 × 393, 740 × 360 and 1024 × 600, in Russian and English (`SIZES`, `LANGS`, `SCREENS` env); measures cut text, things outside the screen, tap targets under 40 px, buttons over buttons, toasts over the top layer's buttons, HUD chips over each other and buttons covered by others; prints `PROBLEM …` lines and saves a PNG of each screen. Run: `node --experimental-websocket tools/cdp.js kingdoms-of-life/tools/overlap-shots.js <out-dir> --limit 300` |

**Run order** before a commit that changes the game: `data-check`, `map-check`, `economy-check`, `blueprint-check`, `battle-check`, `evolution-check` (the sim, fast), then `ui-check` and `newbie-check` (the UI's wiring), `node tools/i18n-check.js kingdoms-of-life` and `node tools/icons-build.js kingdoms-of-life --check`; after a balance change `bot.js` (`--md` when the numbers are final); after a change of the screens `shots.js` and `overlap-shots.js` (no page errors, no `PROBLEM` line that is not known; look at the PNGs). Run `tools/cdp.js` one at a time.

## Recipes

Lines for the browser console (or `ev()` in a `tools/cdp.js` steps file) that put the game into a state. Add one when a session needs it.

| Recipe | Line |
|---|---|
| A new game, no start screen | `Play.newGame('arthropods', 'medium')` (`'sea'`, `'micro'`; `'easy'`, `'hard'`) |
| A clean start (this game only) | `Object.keys(localStorage).filter((k) => k.startsWith('kingdomsOfLife.')).forEach((k) => localStorage.removeItem(k)); location.reload()` |
| The whole map seen | `Cheats.revealMap(); Render.reset()` |
| Rich | `Cheats.resources(); HUD.update()` |
| The colony window | `UI.open('colony')` (the capital; `UI.open('molecule', { k: 'sugar' })`, `UI.open('air')`) |
| Blueprints assembled for free | `G.bp.known.push('glycine', 'nucleotide'); Cheats.assembleKnown()` |
| The Blueprint Book | `UI.open('book')` (key B; every blueprint: `Cheats.allBlueprints(); G.bp.known.push('atp')`) |
| The assembly screen | `UI.open('blueprint', { mol: 'glycine' })` (needs the blueprint known; `{ mol, back: { name: 'colony' } }` returns there) |
| A placement | `Assembly.set('glucose', asmSolve('glucose').map((p, i) => (i === 0 ? null : p))); UI.refresh()` — then `Assembly.put(0, 'O')` finishes it; `Assembly.tapPiece('C')` twice fills every C place (Basic); in Node `placeCheck('glucose', 0, 'C', 'advanced')` |
| Artifacts on the Leader | `for (const id of ['chitin', 'vitaminA']) { grantMolecule(id); equip(selLeader(), id); }` — `leaderBonus(selLeader(), 'def')` → 2 |
| The chain built | after the line above: `{ const col = G.colonies[0]; for (let d = 0; d < 6; d++) { for (const k of ['garden', 'protein', 'genes']) if (!col.b[k] && build(col, k).ok) break; endDay(); } } HUD.update()` |
| Everything built | `Cheats.buildAll(); Cheats.resources(); HUD.update(); UI.open('colony')` |
| Build, hire, move, trade in Node | `build(G.colonies[0], 'garden')`, `hire(G.colonies[0], 1, 12)`, `transfer(G.colonies[0], selLeader(), 'toGarrison', 0)`, `trade(G.colonies[0], 'C', 'sugar', 1)`, `hireLeader(G.colonies[0])` — each returns `{ ok }` or a refusal `{ ok: false, why, params, go }` |
| Tonight's processes without running them | `planProcesses(G.stock)` (`runProcesses()` runs them) |
| The science mode | `Settings.set('science', 'advanced'); UI.refresh()` (`'basic'`) |
| The next week (neutrals grow, hunters wake from week 2) | `Cheats.nextWeek(); HUD.update(); Render.dirty()` |
| A Leader level up | `Cheats.levelUp()` |
| Walk somewhere | `Play.goTo(6, 13)` twice (the first call plans and shows the path, the second walks it); `planPath(selLeader(), x, y); Render.invalidatePath()` only shows it |
| Put the Leader on a tile | `const l = selLeader(); l.x = 20; l.y = 13; reveal(l.x, l.y, leaderSight(l)); Render.dirty()` |
| A card | `UI.open('threat')`, `UI.open('stock')`, `UI.open('leader', { l: selLeader() })`, `UI.open('object', { obj: objectById('srcPhos') })`, `UI.open('neutral', { n: G.neutrals[0] })`, `UI.open('biome', { x: 13, y: 7 })` |
| End days | `Play.endDay()` (in Node: `endDay()`) |
| Next to a neutral | `const n = G.neutrals.find((x) => x.id === 'gLime'); const l = selLeader(); l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Render.reset()` |
| The confirm card, a battle | `UI.open('fight', { n })`; `BattleUI.begin(n)` (the field), `BattleUI.begin(n, true)` (a quick battle and its result) |
| In a battle | `BattleUI.previewAttack('n0')` (the forecast of an enemy stack), `BattleUI.instinct('rollUp')`, `document.querySelector('#battle [data-act=auto]').click()`; Shift+V wins it (`Cheats.winBattle()`) |
| A battle in Node | `startBattle(selLeader(), n); bAuto(G.battle, 'p')` or `quickResolve()` → the result; `act({ t: 'move', to: hexIdx(2, 3) })`, `act({ t: 'attack', target: 'n0', from })`, `act({ t: 'instinct', id, target })`; `battleEstimate(selLeader(), n)` → `{ wins, runs, ratio, lossN }` |
| The evolution panel | `Cheats.buildAll(); G.stock.dna = 20; UI.open('evolve', { tier: 1 })`; in Node `evolve(1, 'env')` (or `canEvolve`, `evoCost(1, 'combat')`) |
| A settlement | `{ const s = objectById('siteCold1'), g = guardOf(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1); const l = selLeader(); l.army.push(makeStack('asaphus', 14, 'env')); l.x = s.x; l.y = s.y; reveal(l.x, l.y, 3); UI.open('object', { obj: s }); }` — the card founds it; in Node `settle(selLeader())` (or `settle(l, [2])`), then `UI.open('colony', { col: G.colonies[1] })` |
| The survival counter | `survivalCount()`; `UI.open('survival')`; `colonyFate(G.colonies[1])` |
| Hunters out | `Cheats.nextWeek()` (week 2: they wake, the mutation pop-up opens); own a source so they have a target: `objectById('srcUp').owner = 'player'`; `hunterPlan(activeHunters()[0])` → tomorrow's way |
| A hunter's forced battle | stand on its way: `const h = activeHunters().find((n) => hunterPlan(n)); const st = hunterPlan(h).steps[1]; const l = selLeader(); l.x = st.x; l.y = st.y; Play.endDay()` |
| A raid on a settlement | `const c = G.colonies[1]; c.garrison = [makeStack('asaphus', 2, 'env')]; const h = activeHunters()[0]; h.x = c.x + 1; h.y = c.y + 1; Play.endDay()` (the toast leads to the place) |
| The catastrophe now, the result | `Cheats.catastrophe(); Play.showEnd()` (Shift+C), then `UI.open('result')`; in Node `catastrophe()` → `G.result` (`{ passed, stars, biomes, K, list, missing }`) |
| A won chapter | three settlements that live on, then the catastrophe: `for (const [id, u] of [['siteCold1', 'asaphus'], ['siteDepths1', 'lunataspis'], ['siteSmokers', 'lunataspis']]) { const s = objectById(id), g = guardOf(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1); const l = selLeader(); G.stock.sugar += 20; l.army.push(makeStack(u, 14, 'env')); l.x = s.x; l.y = s.y; settle(l, [l.army.length - 1]); }` |
| Days before the catastrophe | `G.day += daysLeft() - 7; HUD.update(); Mentor.check()` (the mentor's 7-day warning) |
| The Earth screen, the progress | `UI.open('earth')`; `Progress.get()` (kingdomsOfLife.progress.v1: the stars of each chapter, kingdom and difficulty) |
| The atlas | `UI.open('atlas')`, `UI.open('atlasCard', { id: 'acidsBases' })`; Shift+A opens every card (`Cheats.atlas()`); `atlasOpen(id)` in Node |
| The mentor's hints | `Settings.set('hints', false)` switches them off (the menu); `Settings.set('mentor', 'otto')` (`ada`, `otto`, `mira`, `leo`; none: a random one for each new game); `Mentor.check()` gives the hints of time |
| A checkpoint | `Save.checkpoints()` → `[{ week, day }]` (the starts of the last CHECKPOINT_WEEKS weeks), `Save.restore(week)` |
| Russian | `I18N.set('ru')` |
| The Shift-key cheats | open the page with `?cheats` |
| The sim in Node | `const ctx = require('./kingdoms-of-life/tools/sim-load')(); ctx.run("newGame({ kingdom: 'sea', difficulty: 'hard', seed: 1 }); endDay(); G.stock")` |

## Prototype plan (sessions)

1. **Frame and map** (done). Chapter 1 data, the schematic map, camera, gestures, the Leader (path, movement, fog), atom sources, day and week, the start screen, saving, cheats, `tr()` and the Russian table.
2. **Colony chemistry** (done). The capital screen (`ui/colony.js`), processes and the flow diagram (`sim/processes.js`), Sugar, Protein, DNA, planet O₂ and its week's balance, Nests, hiring, growth, the garrison, the Metabolism Exchange, the Leader Incubator (`sim/colony.js`), the science mode in the menu, `tools/economy-check.js`. Until session 3 a process building opens only through `Cheats.assembleKnown()` (Shift+Y): the colony window's best action at the start is "Assemble the glucose blueprint", and its button opens the blueprint's card ("comes in a later version").
3. **Blueprints** (done). The Blueprint Book (`ui/blueprints.js`, key B, the HUD button with a dot, the menu, the Leader card), the assembly screen in two modes (`ui/assembly.js`: drag and tap, Undo / Clear, big molecules from ready-made blocks, the fact and the cost on completion), the placement rules and assembling (`sim/blueprints.js`), building molecules open their buildings, artifact molecules on the Leaders (4 slots, `leaderBonus`), the blueprint pop-up on the map, `tools/blueprint-check.js`.
4. **Battle** (done). The 9 × 7 hex field (`sim/hex.js`, `sim/battle.js`), turn order by Speed, move / attack / shoot / wait / defend / retreat, retaliation, damage with its reasons (`sim/combat.js`: Attack against Defence, pH, the food chain, shots), instincts paid with Sugar (`sim/instincts.js`), the neutrals' AI and the auto battle (`sim/battleai.js`), the quick battle and the estimate on the threat card, the end (losses, experience, a new level's skill choice, Marine Snow, Hydrogen peroxide, a defeat sends the Leader home); the field and its panel (`render/battle.js`, `ui/battle.js`), the confirm card from the map; `tools/battle-check.js`. Hunters still stand still until session 5.
5a. **Evolution and life on the map** (done). Evolution from the Nest's card (`sim/evolution.js`, `ui/evolution.js`: both variants side by side, DNA prices, the era rule, the O₂ gate stays), the Nests raise only the developed form after it, who can live where (`sim/habitat.js`: travel warnings with the way out, settling, `colonyFate` / `survivalCount` for the HUD's "Will survive: X of K" and its list), settlements (`sim/settlement.js`: the site's card, +10 C, the garrison, Nests 1–2 with half the growth, the colony window reused, shown on the map), hunters (`sim/hunters.js`: from week 2 a predictable way drawn on the map with a tag, a source taken and guarded, a silent raid on a settlement with a toast that leads there, a forced battle for a Leader on its way), the mutation of the week (the week's pop-up), toasts held during a battle (`UI.hold`), `tools/evolution-check.js`.
5b. **The era's end** (done). The catastrophe on its day (`sim/chapter.js`: 56 / 42 / 35 days, 56 / 42 / 42 since 6a; every colony's garrison checked with `colonyFate` against the conditions after, the stacks that cannot live there die, a settlement below SETTLE_MIN is lost with a toast, the capital dies with the Warm Shallows and stays on the map as dead, Leaders on a vanished tile move to the nearest free one), the catastrophe screen (the changed map under it, who lived and who died and why, the mentor's line), the result (`chapterResult`: passed with life in K = 2 / 3 / 4 biomes (2 / 3 / 3 since 6a); ★ passed, ★★ K + 1 biomes, ★★★ the Master of the Era beaten too; a loss names each empty biome with the nearest creature that could live there), the result window (the decision first: Continue to the Earth screen / Try again from a checkpoint, the starts of the last three weeks), the progress (`kingdomsOfLife.progress.v1`), the Earth screen (`ui/results.js`: eras 1–6, only chapter 1 open, its stars per kingdom), "Await the catastrophe" stops at a hunter's attack; the atlas (`data/atlas.js`, `sim/atlas.js`, `ui/atlas.js`: cards opened by events with a fact and "try it", a toast, key A, the menu, the result); the mentors (`data/mentors.js`, `art/mentors.js`, `ui/mentor.js`: four, one picked at random per game or chosen in the menu; the hints of `data/hints.js` in a bubble, one window at a time, skippable, counted as seen after HINT_READ_MS, switched off in the menu, `kingdomsOfLife.settings.v1`); the tutorial (days 1–4: the next step's line under the HUD and a glow on its target); Shift+C, Shift+A, Shift+1; `tools/bot.js` and `docs/balance.md`. What 5b leaves for session 6:
   - **Balance.** The bot won Easy but not Medium nor Hard (10–12 days a settlement): done in session 6a.
   - **The third kingdom** needs its rows in `data/atlas.js` (its creatures), `ERAS` / the Earth screen's kingdom list (`data/chapters.js`), the bot's kingdom list (`tools/bot.js` KINGDOMS; it finds the variants for each biome in the data) and the stacks of the shots' won chapter (`tools/shots.js` `sites`).
   - **Hooks.** `GameEvents`: `catastrophe {result}`, `chapterEnd {result}` (sim/save.js records the stars), `atlas {card}`, `hint {id}`, `settlementLost {colony, why: 'catastrophe'}`. `endDay()` returns null once `G.result` is set. `Mentor.say(id, params, go)` for a new hint; a hint's text and Russian go in `data/hints.js` and `data/lang-ru.js`.
   - **Not done:** the Master of the Era still waits in its Lair as a strong neutral (beating it gives the third star); the Earth screen's later eras only show "in a later version".
6a. **Balance and small fixes** (done). Why a settlement took 10–12 days: the creatures, not the Leader's steps, set the pace — Sugar and Protein (made from carbon) pay for both the buildings and the settlers, so the Nests held creatures nobody could pay for; the first hunter woke 5 tiles from the first natural settlement; the guards of the depths and the vents were far guards on the third biome Medium needs. The data changed (the list and the bot table: [docs/balance.md](../docs/balance.md)): more carbon (Colony Centre 60 / 100 / 140), garden and factory 4 / 8 / 12, a cheaper Colony Centre 2, Leader Incubator and second Leader, SETTLE_MIN 8, 2 stromatoporoids on the DNA link, smaller guards of the depths (6) and the vents (15), the sea's first hunter 6 sea scorpions, the first hunter of Medium away from the cold north, Hard 42 days with K 3, neutrals × 1.2, start × 0.9, 2 hunters. `tools/bot.js` has a good profile (decent with more care: skills, the Upwelling, currents, a margin of settlers, distance from hunters; `--l2` adds the second Leader, which did not pay); the targets are good 70–90 % on Medium and 25–50 % on Hard, decent 20–50 % on Medium, lazy and passive 0 %. The map's labels (a neutral's strength, a hunter's tag, the path's cost) keep clear of the HUD chips, the menu button, the bottom tools and the tutorial bar; the HUD chips are opaque; the Russian templates that put a name in a case are rephrased so the name stays in the nominative ("будет выращивать: Асафус (раньше: Трилобит)"). The week-start checkpoints were checked: End day saves them (the missing one on the shots' result came from the shots skipping days; `tools/shots.js` saves it now).
6b. **The Microworld** (done). The third kingdom playable: on the start screen (three cards side by side), its five levels as in [kingdoms.md](kingdoms.md) with its numbers tuned by the bot (the bacterium's Health 4), its traits in the sim (`sim/battle.js`, `sim/combat.js`, `sim/economy.js`: Division of the creatures also in a garrison, a cyst in the forecast, Stentor growing back, a stromatolite's bacteria in the first 3 rounds and its daily Sugar, decomposers' Marine Snow × 1.5; the virus and eating whole were there since session 4), five concept cards in the atlas (Cells, Microorganisms, What a virus is, Decomposers, Chemosynthesis), the Earth screen's chapter row with the three kingdoms (grey until passed), sea scorpions not among its hunters, the bot, battle-check and evolution-check for three kingdoms, its screenshots. The numbers: [docs/balance.md](../docs/balance.md).
6c. **Polish and the UI sweep** (done). Toasts: none on the start screen; the atlas makes one line a moment ("3 new atlas cards →"); at most `TOAST_MAX` 2 on screen (a routine line goes first); bottom left beside the tools, under the HUD when the pop-up or the selected Leader is there (`UI.avoid`), to the right of the pop-up or waiting; while a window is open only a warning shows (over the window's head), the rest waits (`TOAST_WAIT_MAX`) and comes when it closes. The start screen's three cards are equal (head, trait, style). Russian: «Редуценты» (the school term) for decomposers. Hard: start × 0.7 (was × 0.9: the fast Sea Dwellers were not slowed by Hard), the depths guard 5 arandaspis (was 6: the arthropods lost there): [docs/balance.md](../docs/balance.md). The bugs `newbie-check` found: ways out that went in a circle (a centre that needed itself, garden ↔ centre: `sugarWay`, `proteinWay`), the tutorial's "Take the Limestone Rock" on a tile not yet seen (`pathToward`: the path as far as the map is explored, "Swim that way"), an instinct's way out of an unknown kind. The windows keep a gutter for the close button; the atlas tiles are wider; the HUD chips get tighter when they do not fit (`HUD.fit`). New checks: `ui-check.js`, `newbie-check.js`, `overlap-shots.js`.
6. **Polish.** Phone, PWA, READMEs in three languages, the gallery card, screenshots.

**After the prototype:** real graphics; Swedish; chapters 2–6 and the kingdoms Flora, Fungi, Reptiles, Warm-blooded; sound; free play; cloud saving.
