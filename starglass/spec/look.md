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
Read at a glance: who stands where, how many, what my blow would do.
1. **The ground is painted by the painter of the map:** the terrain of the place, patches of its neighbour, a road, the light of the phase, soot on the Regent's side, small lamps on the player's. Nothing shows a hex while nothing is chosen; then the places in reach are one soft pool of light with a spark in the middle of each, targets get a ring.
2. **Nobody hides anybody:** the rows stand as far apart as the screen allows, tall creatures are drawn smaller than their numbers say (a giant is still the tallest), every stack stands in a pool of light of its side (warm: the player's, dim red: the others'). Whoever is pointed at, asked about or on turn is drawn over the others.
3. **The count** lies at the feet of its own stack and moves aside from other counts and bodies.
4. **A tap hits what the eye sees:** the count, then the body by its outline, then the hex. A stack that already stands beside its target strikes from there; another side only when asked for: a tap on the ground beside the target, with a mouse Shift.
5. **Before the blow:** a card with damage, losses and the answer, and the same losses as a short number beside the counts of both.
6. Creatures: soft thin lines, brush marks and one light like the map, idle movement, a strike, a hit, a fall. On stones, trunks and walls lies what lies on the ground there: snow, moss, rime or nothing.

7. **Nothing lies over the field:** it is laid out between the chain of turns and the actions as they really stand (`size` in `render/battleview.js`), so the cut-out of a phone pushes the field too. On a phone the chain stands a little into the side of the cut-out and begins lower than the corner.

## Drawing
All art is code (Canvas 2D, SVG): `art/`. Creatures are built from parts with a pose (`art/units/*.js`), drawn to a cache per zoom. Found things: `art/artifacts.js`, each told by its name and its one line, readable at 40 px; the rank is the light behind it (a grey breath, a warm lamp, cold stars, a sky that turns), never a frame, and no light may reach the edge of its box.

## Screens
Phone landscape first. Map: resources on top (one line), the sky strip, mini-map, hero and castle buttons, End day. The castle is a picture of the plateau where buildings appear; the best next act is on top. **The figures of a creature** are one line of signs (attack, defence, damage, health, speed, shots: `UiUnit.line`) where it is hired, where its home is built and under a picked stack; its card (a tap on the picture) has the words beside the same signs. An upgrade shows only what changes, old → new, its new ability by name, and one sentence: ten of them fight like so many of the old ones (`UP_WORTH`). `docs/game-ui.md` of the repo is binding.

## Sound
Synthesized: soft bells, wood, wind, glass; blows by what a creature is made of (paper, brass, glass, bell, wax, blade, moss, ember). Music: generative, our own, by phase and place (map, castle, battle). Sound On / Off by one master gain. **Every test runs muted.**

## Speed
Poco X3 Pro: 60 fps while the map is dragged, a day of the AI under 3 s on the largest map, no pause above 100 ms while ground is painted (chunks in slices).
