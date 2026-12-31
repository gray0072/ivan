# Starglass: spec (core and index)

A single-player, turn-based fantasy strategy: days on an adventure map, one castle faction, heroes who grow, battles of
stacks on hexes. Genre: classic hero-and-castle strategy. **Everything concrete is our own**: the world, names, creatures,
their looks and abilities, the numbers, the maps, the texts, the screens and the music. Never take a creature, a name, a
spell or artifact list, a stat table, a map, an interface picture or a tune from an existing game; when a design starts to
look like a particular one, change it (`docs/super-mode-rules.md` › Originality).

Status: **release 3: missions 1 to 6 of 10 are playable from the title to the win, in three languages** (`spec/plan.md`).

| Working on… | Read |
|---|---|
| story, missions, creatures, heroes, spells, artifacts, sky phases, the Underside | [spec/world.md](spec/world.md) |
| the rules: days, movement, economy, castle, heroes, battle, the Regent's AI, difficulty | [spec/rules.md](spec/rules.md) |
| how it looks: the map without a grid, art direction, screens, sound | [spec/look.md](spec/look.md) |
| code: files, the state, module APIs, events, the map format, tools, recipes | [spec/code.md](spec/code.md) |
| what is built and what is next | [spec/plan.md](spec/plan.md) |

Pictures for the READMEs and the gallery: `docs/showcase.gif`, joined from the slides of `tools/showcase-slides.js` (made again with
`node starglass/tools/t.js --experimental-websocket tools/showcase.js starglass` when a mission is released or the look changes), and
`screenshot.png`, in English.

## In one page

- **Player:** one human. A campaign of 10 missions, each a large map with an aim: take every castle of Regent Mor.
- **A day:** move heroes, fight, collect, build one thing in each castle, hire, end the day. Creatures grow every 7th day.
- **Three difficulty levels:** Easy (a child of about 10 finishes it), Medium, Hard (for a player who knows the genre).
- **What is special:** the Underside (a mirrored world under the ice whose changes alter the map above); the sky phases
  known in advance; a Regent whose plans scouting reveals and whose captains remember you; a heroine who carries her
  level, some spells and one piece of gear to the next mission.
- **Platforms:** browser, no build step, desktop and phone (landscape first: 873 × 393), offline PWA, EN / RU / SV.
- **Storage prefix:** `starglass.` · folder `starglass/` · PWA id `/ivan/starglass/`.

## Controls

| | Mouse and keys | Touch |
|---|---|---|
| Move a hero | click a place: the trail and its cost; click again: go | tap, tap again |
| Look around | drag, arrows / WASD, the mini-map; wheel zooms | drag, pinch |
| What is it? | right click or hover | long press |
| Next hero / castle / end day | H / C / E | buttons |
| Menu, close | Esc | button, a tap outside |

Space and Enter press the safe default of a dialog and never spend anything.

## Difficulty

| | Easy | Medium | Hard |
|---|---|---|---|
| Your start stock | ×1.5 | ×1 | ×0.7 |
| Neutral guards | ×0.7 | ×1 | ×1.25 |
| The Regent's income and growth | ×0.6 (mission 4: ×0.5, mission 5: income ×0.36, mission 6: ×0.5, income ×0.25) | ×1 (mission 1: ×0.92, mission 3: ×1.15, mission 4: ×0.94, income ×0.8, mission 5: income ×0.5 (without a satchel ×0.4), mission 6: ×0.8, income ×0.32) | ×1.5 (mission 1: ×1.55, mission 2: ×1.28, mission 4: ×1.27, income ×1.02, mission 5: income ×0.6, mission 6: ×0.85, income ×0.34) |
| The storms on the city (mission 5) | ×0.6 | ×1 | ×1.12 (without a satchel ×0.78) |
| First attack by his captains | after day 21 (an announced raid for a fee on day 12) | after day 16 | after day 8 |
| Undo in battle | every turn | one per battle | none |

## Cheats (keyboard, not in the instructions; a cheated run sets no records)

Alt+1…0 = mission 1…10 · Alt+G = gold and resources · Alt+F = lift the fog · Alt+M = full movement · Alt+W = win the
battle or, on the map, the mission.
