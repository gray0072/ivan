# The world of Starglass

## Story

On an ice plateau stands **Vesper Height**, the city of the Observatory. Its **Great Escapement** turns the sky: days,
seasons, tides. Three winters ago **Regent Casimir Mor** stopped it. The sky hangs in dusk, rivers freeze where they
stood, and the Regent's grey garrisons "keep order until further notice".

**Ilva Tarn**, a lens grinder's apprentice, finds a piece of **starglass** in which the sky still moves. She lights the
first lamp and gathers those who want the morning back.

The truth comes in pieces (missions 4, 7, 9): the mainspring was nearly run down, and Mor stopped the sky to save its last
turns. He told nobody, because he did not believe that people would share the work. In mission 10 the player chooses:
**Wind it together** (every people gives a turn of the key; Mor holds the first one) or **Let it run free** (break the
Escapement; the sky turns by itself, unmeasured and wild). Both are good endings with a price told honestly.

Tone: warm, dry humour, short lines. No gore: beaten creatures fall asleep, stop, scatter or fold up.

## The Observatory (the player's faction)

Seven creatures, each with an upgrade. The numbers live in `data/units.js`; here is what each is for.

| Tier | Creature → upgrade | Role | Ability |
|---|---|---|---|
| 1 | Lamplighter → Lantern Warden | weak shooter | **Mark**: the target takes +10 % from the next stack that hits it (Warden +20 %) |
| 2 | Paper Kite → Storm Kite | quick flyer | Storm Kite: **Static**, the target loses 2 speed next round |
| 3 | Clockwork Ram → Brass Ram | front line | **Run-up**: +6 % damage per hex walked; Brass Ram pushes the target one hex |
| 4 | Stargazer → Astronomer | main shooter | Astronomer: **Forecast**, once a battle sends an enemy stack to the end of the round |
| 5 | Glass Heron → Prism Heron | fragile striker | **Glint**: the first hit it takes is halved; Prism Heron's strike goes through to the hex behind |
| 6 | Pendulum Guard → Great Pendulum | the wall | **Swing**: odd rounds strike +40 %, even rounds take −40 %; the Great Pendulum picks its swing |
| 7 | Sky Whale → Aurora Whale | large flyer (2 hexes) | **Deep song**: friends next to it +1 spirit; Aurora Whale mends a stack once a battle |

## The Dusk Regency (the enemy)

Dusk Page (1, quick infantry) · Ink Crow (2, flyer that blots: −1 attack) · Sealbearer (3, its hit forbids answering) ·
Shadow Fencer (4, strikes and steps back) · Grey Auditor (5, shooter that takes some of the enemy hero's glow) · Eclipse
Knight (6, stronger in eclipse) · Halted Colossus (7, a clock hand that walks: slow, enormous, immune to slowing).
Ranks: a captain's stacks may be "veteran" (+15 % health) instead of upgraded.

## Peoples for hire (dwellings on the map)

| People | Where | Creatures |
|---|---|---|
| Rootfolk | woods | Moss Hedgehog (thorns: hurts who strikes it) · Antler Runner (fast) · Old Oakback (heals each round) |
| Cinderwrights | hills, forges | Cinder Newt (burns for 2 rounds) · Bellowsman (shooter in a line of 2) · Slag Ox (armoured, harder with every hit) |
| Reedmarsh | bogs | Reed Piper (lowers spirit) · Lamp Toad (pulls a target closer) · Fen Serpent (large, never answered) |
| Echofolk | the Underside | Hollow Moth (passes through walls) · Ice Angler (freezes) · Mirror Stag (copies the ability of what it faces) |

A mixed army loses 1 spirit for each people beyond two; the Diplomacy skill lifts that. Mission 7 makes one people an ally: its creatures cost no spirit there.

## Heroes

Classes: **Lensmaster** (magic) and **Watch Captain** (might). Four abilities: **Drill** (the army's attack), **Cover** (its defence), **Focus** (spell strength),
**Breath** (8 glow each; glow is spent on spells). Eight heroes for hire, each with a trait: Ilva Tarn (starglass: +1 sight, one free re-roll of a skill
offer; knows Kindle from the first day), Bram Oke (rams +1 speed), Sefa Lindqvist (kites), Odo Pell (+250 gold a day), Yrsa Vane (frost spells), Tobias
Quill (roads), Maren Holt (sieges), Junia Reck (mercenaries).

Skills (3 steps each, up to 6 per hero, three offered at a level): Roads, Scouting, Supply, Diplomacy, Tactics, Archery,
Shieldwork, Sieges, Lenscraft (Light), Frostcraft, Gearcraft, Echocraft.

## Spells: 32 in four schools

- **Light:** Kindle (damage), Clear Sight (shooters stronger), Guiding Lamp (reveals the map), Dazzle (target misses its answer), Daybreak (large damage, stronger at noon), Lens Ward (magic shield), Beacon (go to own castle), Mend.
- **Frost:** Icicle, Rime (slow), Frozen Ground (barrier hexes), Cold Snap (area), Glacier Shield (defence), Thaw (removes effects), Black Ice (the target slides back), Long Winter (all enemies slower).
- **Gears:** Wind Up (haste), Loosen Bolts (armour down), Spare Parts (rebuilds constructs), Tick (extra step), Overwind (attack up, defence down), Grapple (pull), Turret (a small ally for 3 rounds), Reset (an ability can be used again).
- **Echo:** Whisper (spirit down), Double (a paper copy of a stack), Swap Places, Hush (the enemy hero casts nothing for a round), Sleep, Echo Step (jump on the map), Mirror Wound (returns damage), Recall (some of the fallen return after a win).

Written so far (session 2a), numbers in `data/spells.js`: step 1 Kindle, Mend, Lens Ward, Guiding Lamp, Rime, Icicle, Wind Up, Loosen Bolts, Whisper, Mirror Wound; step 2 Beacon, Glacier Shield, Black Ice, Overwind, Grapple, Hush, Sleep.

## Artifacts

12 slots: head, eyes, neck, cloak, body, main hand, off hand, belt, ring ×2, boots, satchel. About 36 pieces of our own in
three ranks (plain, fine, rare) plus 5 relics; one relic travels between missions.

## The sky

Each day has a phase shown on a strip for the next 7 days; a mission sets the pattern.

| Phase | On the map | In battle |
|---|---|---|
| Dawn | movement +10 % | Frost costs less; the player's side +1 spirit |
| Noon | sight +1 | shooters +10 %; Light stronger |
| Eclipse | sight −2; portals to the Underside open everywhere | Regency +10 %; Echo costs less |

The castle's **Sky Dial** may move tomorrow's phase by one step, once a week.

## The Underside

A second map layer under the ice: dark, blue-violet, lit by what lives there. Same coordinates as above. **Links** join a
place below and above: melt the root of a glacier below and the pass opens above; light a dead lamp below and the fog lifts
above; break a dam below and a lake above drains, leaving a road. Every link is shown to the player as soon as one end of it
has been seen. Way in: portals (blue rings) and the castle's Ice Well.

## The river Slow (mission 2)

Two banks, three bridges and one opinion: it freezes only in the eclipse (on Easy not before the second week). South of it the trade road with the villages Upper Sock and Lower Sock and three toll houses nobody remembers building; north of it three bowls of wild hills with the workings. Kettle Landing lies in the western bend, Paywater, where the Regent counts, in the eastern one. Striped ice posts tell when the river turns; Yrsa Vane, the river warden, joins whoever reads two of them for her. In the corner by Lower Sock hangs a bell that waits to be asked politely.

## The two sides of the ice (mission 4)

Above, Vesper's people hold Underlight in the south-west; the Regent holds Sealwax in the north-east and Countersign on an island in the lake called the Blank, which the ice does not reach. Between them stand the Comb and the Long Tooth, the pass of the Shut Door and the Paper Gate, where papers are checked. Below, under the same hills, lie the Cellar, Moth Row, the Blue Vault, the Cathedral of Roots, the Drowned Street with its bell and its lamp posts, the Dry Gutter behind the Old Dam, the Wax Cellars, the Reading Room, the Cold Store and the Long Pantry. A ring in the ice takes three oil a passage; the Ice Well of a castle leads down too.

The Echofolk grow up: Hollow Moth to Choir Moth, Ice Angler to Deep Angler, Mirror Stag to Second Stag. The relic of the mission is The Lamp That Answers. In the Reading Room a page lies in the ice, the first one of Regent Mor's day book: he measured the mainspring of the sky, and nobody else knows the figure.

## The city besieged (mission 5)

Vesper Height stands in the middle of its town, and the town is laid out like a clock: streets to noon, four and eight, a gate at the end of each with a clock that shows its own hour and nothing else. Round the wall lies the Bathwater, a moat the bath house keeps warm. Outside are the Plank Yard, the Crumb Mill (it grinds only crumbs, with baker's peels for sails), the Warm Well with somebody always in it, Slipper Lane and the Kite Mast, whose kites carry the letters. The Regent has put three Temporary Camps in front of them, numbered, and closed the hills of the Collar with a notice. Beyond it lie Overtime (high walls, few people, working hours: yes) on the North Shelf, Small Print (low walls, many people) in the southern corner, and between them the Long Blotter, a lake of ink ice on which everything he ever signed can be read backwards. In the north-west the Snow Regiment stands to attention; his scouts have counted eleven hundred men.

The lamps outside the walls are the point: on the last night the river wardens look for the one at the yard, the Rootfolk for the mill, the Echofolk for the well, the kites for the mast, and Slipper Lane comes out by itself.

## The Archipelago (mission 6)

The sky stopped while the tide was in, and Regent Mor liked it: high water keeps people where they are registered. So the sea has stayed for three winters behind the Stopgap, a dam of doors, wardrobes and one bolt, built for an afternoon. No tide and no wind, so nothing that needs either sails any more. What sails is paper: the Folding Harbour folds ships out of his old forms, and they move towards light. Captain and guards of the ministry fold their own, on official paper, and do not believe in lamps.

In the south-west lies the Doorstep with the castle Highwater and the harbour. North of it the Three Chimneys stand on their island and smoke, though nobody lights them, and beside them lies the Cat: an island that has curled up round a warm wood, and nobody has dared to find out. In the middle the Stair, all terraces, its shrine on the last step. North of it Saltcellar, a town up to its roofs in the lagoon; its people have moved up one floor and hang their washing between the chimneys. In the south the Teapot, with a spout and a spring that is warm, and the Odd Glove with five long fingers of land. The Regent's castles: Dry Dock in the north-west, a yard that has never seen a ship; Final Notice in the north-east; and Paperweight on a rock in the deepest water, so that nothing blows away. In a dry valley in the far north stands the Stopgap. Out in the lagoon the lamps on their poles are dark: the Doormat Light, the Whisker Light, the Last Word and the others.

When the sea goes out, Herring Street comes up, with its lamps and doors: it leads from the Doorstep over the Stair to Saltcellar, and from there to Dry Dock and to Final Notice, and it leads back just as well. The beds of weed are heath, the mud is mud, four wrecks lie on their sides, and in the middle of the lagoon hangs the bell that used to ring for low tide. The deep water round Paperweight, the Teapot and the Glove stays.

## Two forges (mission 7)

The sky has stopped, so there is no time but what somebody makes. A forge of this world beats hours, and one can carry them home in a tin. There are two. **Long Noon** stands on a warm bare hill in the west of the Common: Tamsin Clamp and the Cinderwrights beat noons, bright round the lid. **Small Hours** lies right under the Common in the ice: the smith Ollo, who says the end of everything twice, and the Echofolk let small hours cool in the dark, and when one is opened every watch falls asleep. The two forges have not spoken for three winters. Each opens a road for whoever shakes its hand: Long Noon blows the plug out of the Flue, a warm valley behind the west wall that ends at Carbon Copy; Small Hours freezes the Long Water, which has never frozen, up to the windows of Pending. Each has one condition: not the other one. The one left standing finds work with the Regent.

Between them, by the crossroads, stands the **Meeting Anvil**, large enough for two. On it lie two halves of a mainspring that do not meet, and the second page of Regent Mor's day book. He went to both forges in his good boots to have the spring of the sky made anew. Both halves were perfect. Then each of them asked whose name would come first on the lid. He offered to leave out his own, and they have not spoken since. If two good smiths cannot share a lid, he wrote, he would not ask a whole country to share the crank: he stopped the sky himself, and they might all be angry with him; that at least they would do together. Under it, in pencil and much later: "I should have asked them a fourth time." So the man in the grey coat did not break the clock. He was the last one who tried to mend it.

Candlemarch, the player's castle, lies in the south behind the Fender. The Long Sill shuts off the north with three holes in it: the Damper, the Buttonhole (buttons will be checked) and the Neck. Behind it Carbon Copy, Red Tape (please take a number) and Pending (the chairs are good). Below: the Cellar, the Ash Cellar under Long Noon, the Umbrella Stand, the Moon Garden, the Choir, Lost Luggage, the Waiting Room, a square of a drowned town that is serving number six, and cold rings that wait for an eclipse, or for somebody with a small hour in his pocket. The Cinderwrights grow up: Cinder Newt to Kiln Newt, Bellowsman to Stoker, Slag Ox to Crucible Ox.

## The Long Eclipse (mission 8)

It is eclipse on Monday, and on all the other days. The Regent has suspended noon until further notice, and seen whole the land looks as it feels: a half-asleep eye. The round lake of black ice in the middle is the **Pupil**, over it stands the ridge of the **Brow**, under it the ridge of the **Lid**. The river **Tear** runs from it to the south, the **Long Blink** comes down to it from the north, the **Sideways Glance** leaves it to the south-east. In the dark the rivers bear and the passes have drifted shut.

Three great lamps still stand. **Early Bird**, the smallest, above the player's castle Nightlight, was the first to be up and had been told to wait. **Broad Day** stands in the middle of the Pupil and has seen everything. **Late Riser**, tall and thin, has a note on the door: five more minutes. Its date is three winters old. Whoever lights one has noon round it, and one long beam to send where it is wanted. Four looking-glasses pass a beam on: the **Shaving Glass** (somebody used the whole valley as a basin), the **Monocle** (the other eye has not been found), a **Hand Mirror** with the hand still to come, and a **shop window** without a shop. Noon opens the passes (the Stitch, the Yawn, the Raised Eyebrow, Second Thoughts) and shuts the rivers, for the player and for the Regent: that is the whole decision, every day anew.

The Regent's castles are Curfew in the north-west, Lights Out in the north-east and Do Not Disturb in the south-east. He wants the lamps dark and says so; his captains put them out by order and hang a coat over a glass. Three hard roads are always open and always watched: the Night Gate, the two Corners of the eye, the Lashes.

## Missions

| # | Name | Map | New thing | His castles | The turn in the middle |
|---|---|---|---|---|---|
| 1 | The First Lamp | 48×48 | map, battle, castle | 1 | the watchtower's keeper joins with rams |
| 2 | The Frozen Road | 64×64 | mines, a second hero, magic | 1 | the river ices over in eclipse and becomes a road for both sides |
| 3 | The Forest Treaty | 72×72 | Rootfolk | 2 | the forest helps only if you leave its groves standing: each keeps the new soldiers of the castle beside it |
| 4 | Under the Ice | 72×72 ×2 | the Underside, links | 2 | a captain follows you below |
| 5 | The City Besieged | 80×80 | defence, walls | 2 | hold out 14 days, then counter-attack |
| 6 | The Archipelago | 96×96 | ships | 3 | when the dam breaks, the sea falls and joins islands |
| 7 | Two Forges | 96×96 ×2 | choosing an ally | 3 | the people you refuse stands with the Regent |
| 8 | The Long Eclipse | 96×96 | eclipse every day | 3 | three great lamps give back noon round them |
| 9 | The Mirror March | 112×112 ×2 | two fronts | 4 | what you take below falls above |
| 10 | The Stopped Sky | 128×128 ×2 | everything, the choice | 5 | each castle taken starts one gear of the sky |
