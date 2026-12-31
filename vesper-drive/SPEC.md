# Vesper Drive — specification

> Source of truth for the game. Core and index here, the parts in `spec/`. Status: session 0 (spec, contracts, plan) written; nothing is built yet.

An original open-city street racing game for one player, in the browser (three.js, no build step, offline, EN / RU / SV). Arcade driving, not a simulator. Everything in it is its own: the city, the cars and their makers, the people, the music, the screens. **Never use** real car makes, models, logos, real cities, names, tracks, menus, liveries or songs from any other game, film or company; when something looks or sounds like a known product, change it.

| Working on… | Read |
|---|---|
| anything in code | [spec/contracts.md](spec/contracts.md) |
| the order of work, what is built | [spec/plan.md](spec/plan.md) |
| the city, districts, races, people, the look | [spec/world.md](spec/world.md) |
| working as a session agent | [docs/super-mode-rules.md](docs/super-mode-rules.md) |

## Idea

You come home to the port city of **Vesper** and inherit your grandfather Viggo's closed garage and his unfinished car, the Halcyon '71. Once a year the city closes its roads for one night: the **Last Lap**, from dusk to dawn through every district. Only the driver who is number 1 on the **Board**, the city's table of 100 racers, may start.

**To win:** (1) beat the leaders of all six districts, (2) be number 1 on the Board, (3) own one car built to 100 %. All three open the Last Lap. The map and the Board show the three from the first hour. After it the game goes on. The hidden parts and tapes are never needed to win.

**The leaders** are people: each speaks before the race, once on the way, and differently after a win and a loss. Until then the leader's car stands beside the gate of the district; after the win the gate wears a crown on the map and a string of lanterns in the colour of the player's car. A lost race can be asked for again at once.

**The Last Lap** is one drive of 11.7 km (5–6 minutes), from the beach of the Amber Coast at dusk through all six districts and past the harbour gate to Heron Quay at dawn: no traffic, clear weather, people with lamps along the road, five opponents. It can be driven again after a loss. The end is a film of about a minute on Heron Quay: the ferry, what became of five people, the garage door; then the figures of this career and free driving.

## The loop

Drive in the city → find a race, a job, a shop, a hidden thing → win money and rating → build the car in the garage → a new district, a stronger rival. A race takes 1–4 minutes, the whole story 6–9 hours.

- **Day and night.** One day lasts 24 minutes; the garage can skip to dawn, noon, dusk or night. By day: dense traffic, shops, jobs, finds, time trials. By night: races, rivals on the street, money and rating × 1.5.
- **Race kinds:** circuit, sprint, drift, drag (manual gears), time trial, chase (stay within some seconds of a leader; the limit is measured for each track, so the driver decides, not the road), duel (started in the free city: get 300 m ahead).
- **Cars:** ten invented ones, three open at the start. Parts are trade-offs: no build is best everywhere. The shop says how many seconds a lap a part saves, and lets you try it on the road before you pay. Each car has a small goal of its own (some races won in it), and rare paints and better cars give the money a use after the first car is complete.
- **The first win** comes by race 2 or 3: until it, the rivals are slower. **Strength** (build rating, 0–1000) means the same for the player and for every rival: how fast the car is, without the driver.
- **Difficulty** (start screen, garage, every restart): **Easy** (steering and braking help, slower rivals, rewind ×5), **Medium** (light help, rewind ×2), **Hard** (no help, faster rivals, no rewind).

## Free driving

Driving about is fun without a menu. It starts after the first race; before it there is one thing at a time.

- **City score.** Near misses, slides, jumps, long clean speed and slipstream fill one chain with a multiplier up to × 5. Three calm seconds bank it, a hard knock loses it. It pays a little nitro and small credits out of a purse that fills with time: ten good minutes bring what one race of the district pays, never more. The same trick in the same place pays less and less, then nothing. In a race it is only shown; in a drift or drag race it sleeps. One line at the top of the HUD; settings → City score switches the line off.
- **Dares.** 45 signs at the road: how fast over a line, how far over a ramp, how many points in one bend. Three marks each and the player's own best. They are on the map after they were seen. When every dare of a district has a mark, its signs wear pennants in the colour of the player's car. Never needed to win. A bot proves that every highest mark can be reached.
- **People** on pavements, squares, at café tables, at race starts and at the gates of the leaders; grown-ups and children, umbrellas in rain, few late at night. They wave, step back, and are gone through the next door before a car could touch them: **nobody can ever be hit**.
- **Small surprises**, one every two or three minutes: somebody at a red light who wants to race to the next crossing, a street musician to stop for, five old cars on their way home at dawn, the last bus of the night, a photographer who waits for a slide. No menu, nothing to lose, a line from Dusk FM for each.
- **The streets at night** are as full as by day: one car or more in sight ahead, and a rival to meet about every two minutes.

## What makes it its own

1. **A living Board.** 99 rivals race each other without you, rise and fall, pass you, ask for a rematch. Each has a car, a style and a mood towards you.
2. **Your own routes.** Draw a route on the map, call rivals, and after three wins on it the street carries your name on its sign.
3. **The tide.** The Low Road over the harbour floor is open at low tide and under water at high tide. The time of the tide is on the map and in the HUD near it.
4. **Races without light.** A district has a power cut; only headlights and neon light the road. The part Headlights lights the road farther, wider and stronger with each level.
5. **Viggo's car.** Its nine parts and his nine tapes are hidden in the city by day; the last ones only at low tide or in a power cut.
6. **Your ghost and your car.** In every time trial and on your own routes a see-through car drives your best run; until you have one, it drives the time of the next medal. The HUD says the gap at every gate. The race card switches it off. A car carries a number, a name plate and up to six stickers drawn by the game; the best stickers are not for sale: a leader, a gold trial, the goal of a car or the Last Lap gives them, so they tell what the driver has done. None of it changes how the car drives.

Not in the game: multiplayer, real money, blood, police chases (maybe later).

## Radio

Three stations: the game's own music (always there, also without the internet) and two of free music by other people, drum and bass and techno. Those songs are links, not files of the game; the player chooses such a station himself. The name of a song is shown when it begins, its maker and licence stand in the settings. No signal: the game's own music plays on.

## Screens

Title (language, difficulty, sound, Continue / New game) · Drive (HUD: speed, gear, nitro, minimap, time of day, one goal chip) · Map (places, races, tide, route drawing) · Race card and result (what is new, three things that are near, one button that leads to the next goal) · Garage (parts, look, tune, dyno, cars) · Board · Pause (with controls, sound, quality, city score) · Photo (from the pause: the city stands still, the eye goes round the car; zoom, tilt, the hour of the picture, a blurred background, the buttons away; a PNG as a plain download). Behind the result of a race that was won its last 12 seconds run once more, seen from three places at the road; any key or tap ends it; not on low quality. One window at a time (`docs/game-ui.md` of the repo).

## Controls

Keyboard: W A S D / arrows, Space handbrake, Shift nitro, E / Q gear up / down, R rewind, C camera, H horn, M map, Enter = act at a place, Esc pause. Gamepad: triggers, left stick, A nitro, B handbrake. Touch: left half floating stick for steering; gas is automatic by default (can be switched): it waits for the first finger, and the car stops by itself at the place of the goal; right half: hold = nitro, buttons brake/reverse, handbrake, act, pause.

**Cheats** (keyboard only, a banner, the save is marked as cheated and sets no records): Alt+1…6 = next to each district's leader; Alt+7 = 100 000 credits; Alt+8 = Board place 2; Alt+9 = all parts and cars; Alt+0 = time of day +3 h.

## Speed

60 fps on a laptop, 30 fps or more on a Poco X3 Pro (873 × 393). Phone budget per frame: 150 draw calls, 200 000 triangles, no real-time shadow map (a blob under each car); at most 4 real lights, all others are painted (emissive, light pools on the road, sprites). Desktop: 350 calls, 700 000 triangles, one shadow map. The sim: at most 4 ms per frame with 7 cars and 24 traffic cars.
