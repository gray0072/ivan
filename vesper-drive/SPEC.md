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
- **Race kinds:** circuit, sprint, drift, drag (manual gears), time trial, chase (stay with a leader), duel (started in the free city: get 300 m ahead).
- **Cars:** ten invented ones, three open at the start. Parts are trade-offs: no build is best everywhere.
- **Difficulty** (start screen, garage, every restart): **Easy** (steering and braking help, slower rivals, rewind ×5), **Medium** (light help, rewind ×2), **Hard** (no help, faster rivals, no rewind).

## What makes it its own

1. **A living Board.** 99 rivals race each other without you, rise and fall, pass you, ask for a rematch. Each has a car, a style and a mood towards you.
2. **Your own routes.** Draw a route on the map, call rivals, and after three wins on it the street carries your name on its sign.
3. **The tide.** The Low Road over the harbour floor is open at low tide and under water at high tide. The time of the tide is on the map and in the HUD near it.
4. **Races without light.** A district has a power cut; only headlights and neon light the road. A brighter lamp is a real part here.
5. **Viggo's car.** Its nine parts and his nine tapes are hidden in the city by day; the last ones only at low tide or in a power cut.

Not in the game: multiplayer, real money, blood, police chases (maybe later).

## Screens

Title (language, difficulty, sound, Continue / New game) · Drive (HUD: speed, gear, nitro, minimap, time of day, one goal chip) · Map (places, races, tide, route drawing) · Race card and result (what is new, three things that are near, one button that leads to the next goal) · Garage (parts, look, tune, dyno, cars) · Board · Pause (with controls, sound, quality). One window at a time (`docs/game-ui.md` of the repo).

## Controls

Keyboard: W A S D / arrows, Space handbrake, Shift nitro, E / Q gear up / down, R rewind, C camera, H horn, M map, Enter = act at a place, Esc pause. Gamepad: triggers, left stick, A nitro, B handbrake. Touch: left half floating stick for steering; gas is automatic by default (can be switched): it waits for the first finger, and the car stops by itself at the place of the goal; right half: hold = nitro, buttons brake/reverse, handbrake, act, pause.

**Cheats** (keyboard only, a banner, the save is marked as cheated and sets no records): Alt+1…6 = next to each district's leader; Alt+7 = 100 000 credits; Alt+8 = Board place 2; Alt+9 = all parts and cars; Alt+0 = time of day +3 h.

## Speed

60 fps on a laptop, 30 fps or more on a Poco X3 Pro (873 × 393). Phone budget per frame: 150 draw calls, 200 000 triangles, no real-time shadow map (a blob under each car); at most 4 real lights, all others are painted (emissive, light pools on the road, sprites). Desktop: 350 calls, 700 000 triangles, one shadow map. The sim: at most 4 ms per frame with 7 cars and 24 traffic cars.
