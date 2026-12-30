# Look and sound

## Art direction (our own)
**"Lantern light on snow":** a world in long dusk, painted like a gouache picture book. Cold ground (slate blue, violet, pale snow), warm light (amber lamps, copper, glass). Lit things are the player's or free; grey, unlit things are the Regent's: after a castle is taken its windows light up, one by one, and the ground round it warms. Shapes are round and a little crooked. Interface: dark glass panels with a thin brass line, cream text; no parchment, no stone frames, no gold bevels, no layout copied from an existing game.

## The map without a grid (the owner's first demand)
The owner disliked the visible squares of `kingdoms-of-life`. The logic has a grid; **the picture must not show it.**
1. No grid lines, no per-tile outlines, no per-tile fill or decoration, at any zoom.
2. A tile is 32 CSS px at zoom 1 (zoom 0.6–1.6).
3. The ground is one continuous layer: smooth borders between terrains, bent by noise, with a transition of 0.5–1.5 tiles; the texture runs in world space and does not repeat visibly. Shores have foam and shallow water, snow has soft drifts, relief is lit from one side.
4. Objects are larger than a tile, stand on a base and overlap what is behind (drawn by y): castle about 6 × 5 tiles, mine 3 × 2, dwelling 3 × 2, hero 1.6 tall. Mountains, forests are masses of big overlapping pieces moved off the tile centres.
5. Roads and rivers are smooth curves with a changing width.
6. The hero's way is a trail of small lantern dots on a smooth curve: warm = today, cool = later days, the day count at the end. The place under the pointer gets a soft ring, not a square.
7. Fog has a soft, drifting edge.
Check: `tools/checks/grid.js` (the ground) and `tools/grid-shot.js` (the full picture, in the browser) measure edges in a rendered map at multiples of the tile against other offsets, the ratio must stay ≤ 1.05. And a fresh pair of eyes says "I see no squares".

## Battle
Hexes almost invisible; only reachable hexes get a soft glow, targets a ring. The ground is the terrain of the map place. Creatures 1.5–2.5 hexes tall, idle movement, a strike, a hit, a fall; count badge below.

## Drawing
All art is code (Canvas 2D, SVG): `art/`. Creatures are built from parts with a pose (`art/units/*.js`), drawn to a cache per zoom.

## Screens
Phone landscape first. Map: resources on top (one line), the sky strip, mini-map, hero and castle buttons, End day. The castle is a picture of the plateau where buildings appear; the best next act is on top. `docs/game-ui.md` of the repo is binding.

## Sound
Synthesized: soft bells, wood, wind, glass; blows by what a creature is made of (paper, brass, glass, bell, wax, blade, moss, ember). Music: generative, our own, by phase and place (map, castle, battle). Sound On / Off by one master gain. **Every test runs muted.**

## Speed
Poco X3 Pro: 60 fps while the map is dragged, a day of the AI under 3 s on the largest map, no pause above 100 ms while ground is painted (chunks in slices).
