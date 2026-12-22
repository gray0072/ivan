# 5. Adventure map: Leaders, colonies, settlements

> Part of [SPEC.md](../SPEC.md). A Russian copy: [adventure_RU.md](adventure_RU.md) (not kept in sync).

## Map

- A top-down map of square tiles. A Leader moves in 8 directions; a diagonal step costs × 1.4. The chapter 1 map is about 32 × 24 tiles.
- A chapter's map is made by hand in `data/maps/ch1.js`: a text grid (one biome letter per tile) and a list of objects with coordinates. A map generator is needed only for free play, later.
- **Fog of war.** Open is what a Leader has seen: a sight radius of 4 tiles (`LEADER_SIGHT`); the molecule Vitamin A increases it. What is open stays open.
- **Path.** A tap on a tile draws the path with arrows. The green part is what the Leader walks today, the grey part tomorrow. Next to it is the number of move points it costs. A second tap — go. The Leader stops if something new comes into view near the way (session 9a: an active hunter, a neutral whose zone touches the rest of the path, an object on it — not every far object).
- **The path rule (session 7a, as in HMM3).** A tile with an object or a colony on it is entered only as the path's last tile: the path goes round every other object, and only the object at the end is visited (picked up, fought, entered). A neutral is fought from a free tile next to it, as before. When the only way leads through an object, there is no path: visit the object first. Hunters already went round objects and colonies (`hunterFree`) and are not changed; `tools/map-check.js` checks that every neutral has a free reachable tile next to it.
- **Two realms (chapter 2, session 11b; [chapter2.md](chapter2.md) › 5, decision 4).** Every tile of chapter 2 is water (💧) or land (🐾), except the meeting tiles — the Tidal Coast and the Fords — where both breathe. An army does not enter a tile of a realm one of its stacks cannot breathe in; an amphibious stack (it tolerates both) goes everywhere, so does an army of them. A mixed army (water and land stacks together) moves only over the meeting tiles. A tap on a target the army cannot reach draws the path to where it stops, a red mark at the border, and a toast with one line why and one button that fixes it: leave the stacks of the other realm in the garrison, take the garrison's stacks instead, give them to the other Leader standing beside it, send the other Leader, go round by the ford (a river), leave them in a colony, build the Leader Incubator for a second Leader, evolve or hire a creature of that realm. A second tap on the same target walks to the stop. A target's card says the same with the same button. In chapter 1 everything breathes water and nothing of this shows.
- **Two Leaders side by side (session 11b).** When another Leader stands on a tile next to the selected one, the Leader card shows its army as a second row: tap a stack, then a slot in the other row, as in a colony (the realm rule on the receiver's tile; each Leader keeps one stack). That is how a sea Leader and a land Leader swap creatures on the coast or at a ford.
- The move cost of each biome and the penalties for conditions a stack does not tolerate are in [world.md](world.md) and [evolution.md](evolution.md).
- **Map layers (session 10c).** The chapter's two questions — where is it dangerous, where can my creatures live — are coloured on the map itself, not only listed in the threat card and the survival list. One button in the bottom tools (key **T**) steps Off → **Danger** → **Life** → Off; its icon shows the layer that is on (a map, a warning sign, a sprout). While a layer is on, its legend stands at the right above the tools: two tabs (Danger, Life), ✕ to turn it off, the colours with their meaning (only the rows that matter now), and a button to the old card (Threat map / Will survive X/K), so the lists stay one tap away. Only seen tiles are coloured; the layer is a cached canvas rebuilt only when what it shows changes ([tech.md](tech.md) › Performance).
  - **Danger:** each neutral's zone (its tile and the eight around it, where a move ends) in the colour of its strength word against the selected Leader — green weaker, yellow equal, red stronger, deeper for "very" (the tones of the labels); an awake hunter's way for tomorrow as red tiles and its hunting ground (the tiles within `HUNTER_RANGE` steps, where it goes for the player's settlements and sources) inside a dashed red line; before the catastrophe the biomes that vanish (red hatching) and that change (yellow hatching, with the new condition's icon, e.g. ❄ on the Muddy Floor).
  - **Life:** for the selected Leader's army, or (the switch "My army / Can hire") the creatures the capital's Nests can hire now: green where every stack can live, yellow where some can, red where none can (the travel penalty and the battle penalty of [evolution.md](evolution.md) › Travel), each colour's area outlined; a badge with the icons of the conditions they cannot stand (❄ cold, ⬇ depth, ◌ stagnant water) on a sparse grid of the yellow and red tiles, the legend naming them; the biomes that stay after the catastrophe and have no surviving settlement yet get a gold dashed border and a gold star on their free sites — the survival goal "Will survive: X of K" read on the map.

## Day and week

- **Day:** Leaders get their move points back (`LEADER_MOVE`, about 12 tiles), sources give atoms, colony processes make molecules, hunters move, and each colony can build one building. The game is saved.
- **Week** (7 days): creatures grow in the Nests, the mutation of the week ([evolution.md](evolution.md)), a checkpoint for "Restart the week". Neutrals get 10 % stronger (`NEUTRAL_GROWTH`), so waiting does not pay.
- The countdown to the catastrophe is in days and is always visible in the HUD.

## Leader

- **Why "Leader" and not "alpha":** an alpha is the top animal in a pack, the one with the first right to food and to breed. A Leader is the one who leads. This is more exact: a Leader leads the kingdom to new places.
- A Leader is a large individual of its kingdom, with a portrait and a random name from the kingdom's list (`data/kingdoms.js`).
- **Stats:** **Attack** and **Defence** are added to the creatures' stats in battle; **Instinct** is the strength of instincts; **Move** is move points a day.
- **Army:** up to 5 stacks (`ARMY_SLOTS`). A stack is a number of creatures of one form and one variant. Two stacks of the same kind may stand side by side.
- **Splitting and merging (session 7a, as in HMM3).** The Leader card shows the army as 5 slots. Tap a stack, then: tap another slot to move it there (onto a free slot: it moves; onto a stack of the same form and variant: they merge; onto another kind: they swap), or press **Split** and choose with a slider how many go to a free slot (−, +, Half, Max). A Leader keeps at least one creature.
- **Experience** comes from battles and from Fossil objects. At a new level one stat grows by +1, and the player chooses one of two skills: a new one or the next level of one already taken.
- **Instincts:** the 3 instincts of the kingdom open at levels 1, 3 and 6 ([battle.md](battle.md)).
- **Molecules:** 4 slots for artifact molecules ([molecules.md](molecules.md)).
- **Defeat:** the Leader returns to the capital without an army. The level, skills and molecules stay.
- **Up to two Leaders per chapter.** The second is hired in the capital (the Leader Incubator building).
- **Start of chapter 1:** one Leader of level 1; in the army 20 level 1 and 8 level 2 creatures of the kingdom; in the capital the Colony Centre 1 and Nests 1–2. The starting store is in [life.md](life.md).

### Skills

Six skills, three levels each (I / II / III). Fewer than in HMM, so the choice at a new level is easy to understand.

| Skill | What it gives |
|---|---|
| Anatomy | +1 / +2 / +3 Attack to all creatures |
| Immunity | +1 / +2 / +3 Defence to all creatures |
| Instinct | +1 / +2 / +3 Instinct |
| Biochemistry | processes in the colony where the Leader stands give 15 / 30 / 50 % more |
| Genetics | evolution variants cost 15 / 30 / 50 % less DNA |
| Ecology | the travel penalty of biomes a stack does not tolerate is 50 % smaller / gone / gone and +2 move points |

## Capital

The colony screen (session 7a) is a town like in HMM3, made for a phone in landscape (873 × 393 first). It follows the rules of [docs/game-ui.md](../../docs/game-ui.md):

- **Top strip:** the colony's name and biome, the stock, and a "Colonies: N" button when there are settlements (it lists them). Under it the advice line: the best action now ("Hire 12 trilobites", "Assemble the glycine blueprint: opens the Protein Factory") with its button; a settlement shows its survival line instead. *Session 8b:* the advice follows the plan of a winning player: the chain (Algae Garden, Protein Factory, Gene Vault), then the environment variant that the settlers of a biome that stays still need ("Open the cold-tolerant Asaphus in the Evolution: settlers for the Cold Sea."), the settlers to hire ("Hire settlers: …"), the mutation of the week, the highest Nest, the next building that makes the colony grow (Colony Centre 2, Algae Garden 2, the Exchange, Protein Factory 2).
- **The scene:** a drawn underwater picture with three areas: **Resources** (Algae Garden, Vent Bacteria, Protein Factory, Gene Vault, Metabolism Exchange), **Centre** (Colony Centre, Leader Incubator) and **Creatures** (Nests 1–5). Each building has a fixed spot. A built one has its level badge and a short line (what it makes tonight, how many creatures wait); one that can be built now has a dashed outline and a "+" (green when the stock covers it); one that is locked is a dim silhouette with what it needs.
- **Building cards.** A tap on a building opens its card in place of the scene, with "← Colony" to go back (one window at a time):
  - a **Nest**: the recruit box like in HMM3 (a slider, −, +, Max, the cost, "They go to" the visiting Leader's army or the garrison), Hire, Evolution, and the creature's stats;
  - a **process building**: tonight's output and its formula ([life.md](life.md)), the next level and what it costs;
  - the **Colony Centre**: the Build hall, a grid of every building of the colony with its state and price;
  - the **Metabolism Exchange**: the market; the **Leader Incubator**: a second Leader.
- **Bottom rows:** the garrison and the visiting Leader, 5 slots each (see "The Leader in a colony").

| Building | What it gives | Opens with |
|---|---|---|
| Colony Centre 1–3 | +60 / 100 / 140 C a day from the water; buildings cannot be of a higher level than the centre | there from the start (level 1) |
| Algae Garden 1–3 | photosynthesis: 4 / 8 / 12 Sugar a day × the light (the capital in the Warm Shallows: 6 / 12 / 18); only in a biome with light | the glucose blueprint |
| Protein Factory 1–3 | 4 / 8 / 12 Protein a day | the glycine blueprint |
| Gene Vault 1–3 | 1 / 2 / 3 DNA a day | the DNA link blueprint |
| Nest of level 1–5 | hiring creatures of the level, weekly growth (and one week's growth when it is built); the Evolution button opens variants of the developed form for DNA ([evolution.md](evolution.md)) | Nests 1 and 2 are there from the start; Nest 3 with Colony Centre 1, Nest 4 with 2, Nest 5 with 3 |
| Metabolism Exchange | trades atoms and molecules at a rate | Colony Centre 2 |
| Leader Incubator | a second Leader (20 Sugar + 20 Protein), hatched with no army in the colony (next to it when a Leader stands there) | Colony Centre 2 |

- Buildings cost Sugar + C, mostly C (the numbers are in `data/buildings.js`; level 1 of the garden, the factory and the vault: 5 + 30, 10 + 30, 15 + 50). One building a day per colony. **The Sugar floor** (session 8b): while no colony makes Sugar (no Algae Garden, Vent Bacteria nor Exchange), hiring, the second Leader, a settlement, an instinct and the other buildings keep the Algae Garden's 5 Sugar — "Keep 5 Sugar for the Algae Garden: without it no new Sugar comes." with a button that builds it; without the floor a child who hired everything on day 1 could never get Sugar again. The Exchange warns when Sugar or Protein is given for carbon ("Carbon comes every day for free: Sugar traded for it loses half of what it cost."; no Max lots then) and reminds that carbon builds everything when carbon is given.
- **Hiring** follows rule 13 of game-ui: "Hire all (N)" when the Protein and Sugar cover it, otherwise as many as they cover ("Hire 7"). In the Nest's card the slider picks any number. Creatures go to the army of the Leader standing in the colony (the selected one first; onto a stack of the same kind, or into a free slot), or to the garrison when there is none, when its army has no room, or when the player picks "the garrison". When neither has room the button is grey: "No free slot for … : merge two stacks of the same kind first." Levels 4–5 need planet O₂ ("Needs O₂ 12 %, now 11.4 %. Photosynthesis raises oxygen: grow the Algae Garden."). *Session 8b:* while settlements are still needed, the slider starts at a count that keeps the 10 Sugar of a settlement and says so ("The slider keeps 10 Sugar to start a settlement; Max spends it too.", a warning when the count is above it); a combat variant in the Evolution warns while the settlers' environment variant is not open ("Your settlers need … first: for the Cold Sea.").
- **The garrison** holds up to 5 stacks, like an army.

### The Leader in a colony (session 7a, as in HMM3)

- **A Leader enters a colony by swimming onto its tile.** Arriving there opens the colony screen with that Leader visiting. A Leader standing in a colony is its visitor: tapping the colony (or the Leader) opens the screen again.
- **Tapping one's own colony** when the Leader is elsewhere draws the path to it (a toast says so and can open the screen at once); the second tap swims there. With no path the screen opens at once.
- **The Town button** in the bottom tools (key **C**, by its place on the keyboard, so it works in any layout) opens the colony where the selected Leader stands, else the capital; the "Colonies" button switches to a settlement.
- **The two rows** at the bottom are the garrison and the visiting Leader's army ("No Leader in the colony" and a button to bring one when there is none). Tap a stack, then a slot in either row: onto a free slot it moves (a stack of more than one creature opens the split dialog: how many move), onto a stack of the same kind they merge, onto another kind they swap. **Split** divides a stack into a free slot of its own row. A Leader keeps at least one creature; a settlement keeps `SETTLE_MIN` creatures that can live there. The Leader's name in its row opens the Leader card.
- The screen always shows who is visiting and, in a Nest's card, where the hired creatures go.
- **The capital's garrison** is the creatures that stand in it without a Leader. In the catastrophe the capital is checked like a settlement ([world.md](world.md)).

## Settlements

- A **settlement site** is marked on the map with an icon. Each biome has 1–2 of them; a neutral usually guards them.
- **To found a settlement:** the Leader stands on the site and leaves stacks there with at least `SETTLE_MIN` creatures together (8), all of which **can live in this biome**, and pays 10 Sugar. The site's card lists the army's stacks (a stack that cannot live there is grey, "needs ❄"); every stack that can live there has a slider (−, +, All / None) for how many stay, and all of them are picked at first, but the Leader keeps at least one creature. Part of a stack can stay (session 7a): the rest goes on with the Leader. If there are no creatures that can live here, the button is grey: "The Cold Sea needs ❄. There are no cold-tolerant creatures in the army — open the variant in the level 1 Nest's Evolution".
- **A settlement gives:** +10 C a day and one "biome with life" for the chapter's result. It can build one process building that fits its biome (an Algae Garden where there is light; Vent Bacteria at the vents) and a **Nest** of levels 1–2 with half the growth.
- **Shell Wall** (session 8a, the fort of HMM3): a settlement's building (10 Sugar + 50 C, `data/buildings.js` `wall`). When a hunter attacks the settlement, its creatures get +`WALL_DEF` (3) Defence; the same when a hunter attacks a Leader standing in the walled settlement. It opens when the player owns a Limestone Rock (shells are calcium carbonate, CaCO₃): the locked card says so and shows the nearest rock on the map. The capital cannot build it (hunters never attack the capital): its card says why. In the town it stands in the Centre area.
- Any Leader can add creatures to the **garrison** or take them out (the rows of the colony screen, whole stacks or a part), but at least `SETTLE_MIN` creatures that can live there stay. The settlement's window is the colony screen with its own top line: will it live through the catastrophe, and if not, the way out (Evolution, or hire the right creature).
- **A settlement is lost** if a hunter beats its garrison (the battle is resolved by itself, by the auto battle rules) or if fewer than `SETTLE_MIN` creatures are left in it after the catastrophe. The site can be taken again.

## Map objects (chapter 1)

| Object | What it does |
|---|---|
| Atom source | gives atoms every day ([life.md](life.md)) |
| Blueprint | a molecule blueprint for the Blueprint Book ([molecules.md](molecules.md)) |
| Marine Snow | atoms (lies on the map from the start and appears after battles) |
| Fossil | experience and an atlas card about an extinct creature; the first study of each fossil (by any Leader) uncovers a piece of the fossil map (session 10d, below). Five in chapter 1 (`fos1–fos5`) |
| Fossil bed (session 10d, the Grail of HMM3) | hidden until the fossil map shows it; then a gold ring with a red cross on its tile. A Leader standing on it digs (the rest of the day's move points): the atlas card "A fossil bed" and the chapter's third star |
| Gene Spring | +1 to a stat (once per Leader) |
| Current | a fast way in one direction |
| Whirlpool | a teleport to its paired whirlpool |
| Settlement site | see above |
| Lair of the Master of the Era | a boss battle; the reward is the ATP blueprint and ★ |
| Sunken Carcass (session 8a, the treasure chest of HMM3) | a choice, once: its atoms (C, N, P) go to the stock, or experience to the Leader. The card says both amounts. Three in chapter 1 (`carcass1–3`), bigger further from the capital. Atlas card "Food fall" |
| Jellyfish Polyps (session 8a, a creature dwelling of HMM3) | guarded by 8 jellyfish at first; a Leader standing on it makes it the player's (a pennant). It grows `DWELLING_GROWTH` × the creature's weekly growth (6 jellyfish) each week; its card hires them for Protein + Sugar into the army of the Leader standing on it. Hunters go for it like for a source and take it. One in chapter 1, in the Cold Sea (`polyps1`): jellyfish tolerate cold. Atlas card "From polyp to jellyfish" |
| Radiolarian Swarm (session 10f, a dwelling of single cells) | the same rules as the Jellyfish Polyps for radiolarians (glass shooters of the plankton, tolerate cold): guarded by 7 foraminifera and 6 radiolarians (`gSwarm`, a middle guard), 6 a week while yours (they divide, the card says so), for the Microworld they are kin (they fight as its own cells: Division, comfort). One in chapter 1, in the north-west corner of the Cold Sea (`swarm1`, 1,1; its guard at 2,1), off the hunters' ways (in the Depths past the reef it turned a hunter's way and the good bot's games). Atlas card "Plankton" |
| Tide Pool (session 8a, the Arena of HMM3) | a choice, once per Leader: hunt the trapped prey (+`TIDE_BONUS` (1) Attack) or bear the heat and salt (+`TIDE_BONUS` Defence). One in chapter 1 (`tide1`). Atlas card "Tides" |

The three objects of session 8a stop the Leader and open their card when the walk ends on them (a path through them stops there, by the path rule). Tapping a selected Leader that stands on an unused one opens its card again.

- **The Lookout tree** (chapter 2, session 11b; HMM3's Redwood Observatory): a tall Archaeopteris in the First Forest. A Leader that visits it stops and sees `LOOKOUT_SIGHT` (8) tiles around, every visit; a toast says so.

### The fossil map and the fossil bed (session 10d; HMM3's obelisks, puzzle map and Grail)

- **The idea.** Fossils are clues that lead scientists to a fossil bed (a Lagerstätte): a place where mud buried animals so fast that even soft bodies were kept, like the Burgess Shale (Canada, about 508 million years ago, found by Charles Walcott in 1909) or the Orsten of Västergötland. The chapter's map hides one (`bed: { x, y, card }` in `data/maps/ch1.js`: at the foot of the Ancient Reef on the Muddy Floor, (11, 16)).
- **The fossil map.** A picture of the sea around the bed (12 × 9 tiles, the biomes' colours on old paper, its rocks, sites and sources) under `FOSSIL_MAP_COLS` × `FOSSIL_MAP_ROWS` (4 × 3) stone pieces. Each fossil studied for the first time by any Leader (`G.fosMap`, in the order studied) lifts its share (12 / 5 fossils): the far pieces first; the piece with the bed's red cross comes with the `FOSSIL_MAP_SHOW`-th (3rd) fossil. From the 2nd fossil it names the biome. The window (`fossilMap`) opens from the HUD chip (the puzzle and "1/3"; a pick once the bed is marked; gone once it is dug), the menu, the atlas's Fossils tab, the toast of a new piece, and the key **F**; its decision first: Dig here, Show on the map (the bed), or Go to the nearest fossil not studied yet.
- **The bed marked.** With `FOSSIL_MAP_SHOW` fossils studied the bed's object appears on its tile (before that the tile is plain water, so no path goes round it and nothing gives it away) and its tiles are seen; a pop-up says so (Show on the map, Fossil map). For a 10-year-old the ring on the map comes with the picture: nobody must read the place from the picture alone.
- **Digging** (as in HMM3): a Leader standing on the bed digs from its card or the fossil map; it takes the rest of the day (at least some move points left, else "Dig tomorrow" with End day as the way). It opens the atlas card "A fossil bed" (the Burgess Shale story, the Orsten, a plaster fossil to make at home) and a pop-up; `G.bed.dug` is the day. The chapter's ★★★ is the fossil bed found **or** the Master of the Era beaten ([world.md](world.md) › Result).
- **Reachable.** The bed is out of every neutral's zone and, with at least `FOSSIL_MAP_SHOW` fossils, reached without passing a far guard (`tools/map-check.js`): fos1 by the capital, fos5 on the way to the DNA link, fos2 by the Cold Sea's middle guard, fos3 on the south mud, fos4 far east. The good bot studies the fossils on short detours and digs while it waits for settlers (`tools/bot.js`).
- **Texts.** The mentor's hint at the first piece (`firstFossil`, with a Fossil map button), the atlas card "How fossils are found" (the first piece: rocks of the right age, geological maps), the fifth fossil's card "An Orthoceras fossil" (the red limestone of Öland in Swedish floors and window sills).

## Neutrals and hunters

- **A neutral stack** stands on a tile and guards it and the tiles around it: the only way past is through a battle. Above the stack is a label "Jellyfish · about 20 · stronger than you". Weak neutrals may **step out of the way by themselves** if the Leader's army is much stronger (`FLEE_RATIO`): this saves the child's time.
- **A weak group offers to join** (session 8a, as in HMM3): when the Leader's army is at least `JOIN_RATIO` (3) times stronger and wins for sure, moving next to the group opens its card with "Join your army for N Sugar" (`JOIN_PRICE` × their Protein + Sugar hire cost, rounded up), "Let them go" (they leave), Fight and Quick battle. The join needs a free army slot or a stack of the same kind; with no slot or too little Sugar the button is replaced by the reason and a way. Viruses (`noJoin`), hunters, the Master of the Era and creatures that cannot move never join; nor does anyone before the first battle. Joining checks the offer before fleeing: a group that would join does not step away by itself.
- **A hunter** is a wandering neutral stack with a mark. Hunters come out from the second week of chapter 1. Once a day a hunter takes up to `HUNTER_STEPS` steps towards the nearest settlement or source of the player within `HUNTER_RANGE`. Its path for tomorrow is always drawn with an arrow. If it reaches a settlement, the battle with the garrison is resolved by itself (a toast tells the result and leads to the place); if it reaches a source, the source goes to the neutrals: the hunter stays next to it as its guard and roams no more (beat it to take the source back). A beaten hunter does not come back. This is not an AI opponent, only one movement rule.
- **Hunters by realm (chapter 2, session 11b):** a hunter starts on a tile of its own realm and walks only where its army breathes, so a sea hunter raids only what the sea reaches, and a land hunter what the land reaches (the meeting tiles are both).
- Hunters go for settlements and sources, **never for the capital**. The way is a breadth-first search in a fixed order, so the arrow on the map is exactly the night's move. A Leader does not block the way: **a Leader with an army standing on the arrow is attacked** in the night — the battle opens at once (Fight or Quick battle; a retreat is still possible inside it). A Leader next to the arrow is safe: stepping aside is the careful answer to a hunter that is too strong. The hunter's card says where it goes and in how many steps. Chapter 1, Medium: two hunters (`CHAPTERS[1].hunters`, `HUNTER_STEPS` 3 a night, `HUNTER_RANGE` 10).
