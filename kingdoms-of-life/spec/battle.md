# 6. Battle

> Part of [SPEC.md](../SPEC.md). A Russian copy: [battle_RU.md](battle_RU.md) (not kept in sync).

## Field

- A field of **9 × 7** hexes (`BATTLE_W`, `BATTLE_H`) fits whole on a phone in landscape (844 × 390). The player's army stands on the left, the neutrals on the right, one stack per hex.
- Obstacles depend on the biome: corals and sponges on the reef, chimneys at the vents. They are placed from the battle's seed.
- A stack is one figure with the number of creatures. A coloured dot shows the pH, a digit the level. An icon shows the food-chain link. A shooter carries a bow badge (a target until session 15b) with its shots left (session 7b, below).

## Turns

- **The order** is by Speed, from highest to lowest; on a tie the player's side and the neutrals take turns. The order bar is visible at the top.
- On its turn a stack does one of:
  - **move and/or attack**: no more steps than its Speed;
  - **shoot**, if it is a shooter and no enemy stands next to it;
  - **wait** — act at the end of the round;
  - **defend** — +30 % Defence until its next turn.
- **Retaliation:** an attacked stack strikes back once per round. A shot gets no retaliation.
- A shooter with an enemy next to it shoots at half damage. It has `shots` shots (usually 8).
- **The Leader's instinct:** one per round, on any turn of its side, paid with Sugar from the store. If there is not enough Sugar, the button is grey and says how much is missing.

## Damage

```
damage = number of creatures × random(min…max)
         × (1 + 0.05 × (attacker's Attack − target's Defence))   // within × 0.3 … × 3
         × pH × food chain × adaptations and biome
```

A creature's Attack and Defence include the Leader's Attack and Defence. Whole creatures die; the rest of the damage wounds the top one. **The forecast** before an attack: "Damage 12–18, 2–3 will die · Retaliation: 4–6". Under it are at most two icons of the multipliers that apply, with a label ("acid dissolves limestone × 1.5"); the rest on a tap.

## Acids, bases and limestone

A creature has one of four chemical body types. The dot's colour is like the red cabbage indicator used at school.

| Body | Dot | Who |
|---|---|---|
| Acidic | red | sulfur bacteria, an amoeba with Acid Secretion |
| Neutral | purple | most |
| Limestone (a shell or test of limestone, CaCO₃) | white with purple | trilobites with a Limestone Shell, sea urchins, nautiloids |
| Alkaline | green | the army of a Leader carrying the molecule Ammonia |

There are three special cases; in all others × 1:

| Attacker | Target | Multiplier | Why |
|---|---|---|---|
| acidic | limestone | × 1.5 | acid dissolves limestone (chalk fizzes in vinegar) |
| acidic | alkaline | × 0.5 | a base neutralises the acid |
| alkaline | acidic | × 1.5 | a base quenches acid |

- Limestone is a trade-off: it gives protection (+2) against everyone, but acid dissolves it. The same rule comes back in chapter 3: acid water dissolves shells.
- The first battle where the rule applies opens the card "Acids, bases and limestone" with an experiment for home: put a drop of vinegar on chalk, and the chalk fizzes.

## Food chain

Every creature has a **link**: 1 — producers (they make Sugar themselves: algae, cyanobacteria, sulfur bacteria), 2 — eat producers or mud, 3 — predators, 4 — top predators. Separately there are the **decomposers** (ordinary bacteria): they are outside the chain and break dead matter back into atoms. **An attack on the link one step lower: × 1.25** ("a predator and its prey"); on decomposers and from them — × 1.

A link can change with evolution: Anomalocaris is a top predator, while its relative Aegirocassis filters water, like a whale. The food-chain rule switches on from the second week of chapter 1 (until then it is not in the forecast), so a beginner does not get everything at once. The first such hit opens the card "Food chains".

## The Leader's instincts

An instinct is behaviour, not magic. Every kingdom has three instincts; they open at Leader levels 1, 3 and 6. An instinct's strength grows with the Leader's Instinct. It costs Sugar because the energy for muscles comes from respiration (the card "Cellular respiration" opens with the first instinct). The numbers are a draft.

| Kingdom | Level 1 | Level 3 | Level 6 |
|---|---|---|---|
| Arthropods | **Roll Up** (2): a stack gets +100 % Defence until its own turn | **Moult** (4): a stack sheds its shell and heals 20 + 6 × Instinct Health | **Ambush** (6): a stack acts right now, out of turn |
| Sea Dwellers | **Silt Cloud** (2): stir up the mud — enemy shooters shoot at half damage for 2 rounds | **Shoal** (4): a level 1–2 stack acts once more | **Jet Dash** (6): move one of your stacks to any free hex |
| Microworld | **Growth Burst** (2): a level 1–2 stack gets +15 % creatures | **Cyst** (4): a stack cannot be harmed for 1 round, but does not act | **Acid Burst** (6): acid damage to a hex and the six around it, 15 + 6 × Instinct |
| Flora (session 12b, chapter 3 on) | **Thick Bark** (2): a stack gets +100 % Defence until its own turn | **Regrow** (4): a stack grows back 20 + 6 × Instinct Health from its roots | **Seed Rain** (6): a new stack of 5 + 2 × Instinct mosses sprouts on a free hex next to one of your stacks (it acts from the next round and stays where it sprouted after the battle) |
| Reptiles (session 13b, chapter 4 on) | **Bask** (2): a stack gets +2 Attack and +2 Speed until the end of its next turn | **Tail Drop** (4): the next strike on a stack this round misses | **Boom** (6): enemy stacks within 2 hexes of a stack get −2 Attack for 2 rounds |

## Neutral behaviour (and auto battle)

A short set of rules in order; the first that fits is done:

1. A shooter with no enemy next to it shoots at the stack where it deals the most damage measured in the creatures' price.
2. If it can reach and attack, it attacks the target where "damage in price − retaliation in price" is largest.
3. Otherwise it moves towards the nearest enemy. A slow stack that will not reach anyone this round may **wait**.
4. The Master of the Era also uses its special ability when it is ready.

The player's auto battle follows the same rules; it does not use instincts. **Quick battle** is the same auto battle without animation, straight to the result screen.

## Battle result

- **Victory:** experience for the Leader (the total Health of the beaten / `EXP_DIV`), Marine Snow on the battle tile ([life.md](life.md)), the stack's loot if it had any. The first meeting with a new creature opens its atlas card.
- **Defeat or retreat:** the Leader returns to the capital without an army; the neutral stack stays with its survivors.
- The result screen is short: who died on both sides, experience, new cards. One button: **Next**.

## Checks

`tools/battle-check.js` runs thousands of auto battles: level against level at an equal price, every kingdom against every other, variants against base forms. The report goes to `docs/balance.md`.

## The prototype (session 4): what was built differently

- **Neutral groups.** A neutral stack is split on the field into up to `NEUTRAL_GROUPS` (3) stacks, one per `NEUTRAL_GROUP[level]` creatures (12 of level 1, 8 of level 2 …); the Master of the Era stays one stack. The player's stacks stand as they are in the army.
- **Turn order:** a stack that waits acts at the end of the round, in the order the stacks waited. A level-1–2 Microworld stack brings back 10 % of its dead at the start of a round. A battle that lasts `BATTLE_MAX_ROUNDS` (40) rounds ends as a defeat.
- **Moving and attacking:** a tap on a green hex marks it, a second tap swims there; a tap on an enemy shows the forecast, a second tap strikes. The forecast shows the two biggest multipliers with their reasons; the others count but are not listed (no "rest on a tap" yet).
- **Damage:** Defend gives +30 % to the Defence part of the formula (Roll Up +60 % with that trait; the instinct Roll Up +100 %). The random roll is done for at most `ROLL_SAMPLE` (10) creatures and scaled, so big stacks do not cost time.
- **Instincts:** Ambush works only on a stack that has not acted this round; Acid Burst hits enemies only (never the player's own stacks); Silt Cloud is refused when the enemy has no shooters. The auto battle uses no instincts.
- **The neutrals' AI** (`sim/battleai.js`) follows the rules above; a stack also waits when it has not waited and an enemy still acts this round. The Master of the Era has no special ability yet (it cannot be beaten with the starting army anyway).
- **The estimate** on the confirm card and the threat label: `ESTIMATE_RUNS` (3) quick battles with fixed seeds; their ratio (> 1: the neutral is stronger) comes from the Lanchester square law over the survivors. "Expected: victory, you lose about N of M" / "defeat" / "hard to say"; a sure victory that costs more than `COSTLY_LOSS` (25 %) of the army reads "Victory, but costly: you lose about N of M" in orange, so a child sees the risk.
- **Stepping out of the way:** a neutral that would lose every quick battle with ratio ≤ 1 / `FLEE_RATIO` swims away when the Leader comes next to it — never in the first battle of a game, never a stack that cannot move, never the Master of the Era.
- **The result:** the button is **Continue** (and **Open the capital** after a defeat or a retreat). Instead of opening atlas cards (session 5) the window shows one fact line (pH, the food chain or cellular respiration) and marks it in `G.atlas`. No loot yet. A new Leader level offers a choice of two skills (`UI.views.skill`, also from the Leader card).
- **A defeat or retreat:** the Leader goes to the capital with no army; the neutral keeps its survivors. Marine Snow (C and N from the dead creatures' protein) sinks on the neutral's tile after a victory.
- **Map counts:** the chapter-1 guard numbers were tuned with `tools/battle-check.js` so the near guards are clearly weaker than the starting army of both kingdoms and the way Upwelling → hire → DNA blueprint is won.

## The Microworld (session 6b)

- **Division** works for the creatures of levels 1–2 of the Microworld wherever they fight: with a Leader, in a garrison raided by a hunter. A floating "+N" shows it; the first one opens the card "Microorganisms".
- **The forecast** names the Microworld's reasons: "a virus attacks cells × 2" (a bacteriophage on a cell), "it swallows weak prey whole × 1.5" (an amoeba on a stack below half its Health), "a cyst cannot be harmed × 0" (a stack in a Cyst: no damage, no strike back).
- **Stentor** heals 10 % of the Health its stack lost at the start of its turn; a **stromatolite** sends out bacteria next to it in the first 3 rounds ([kingdoms.md](kingdoms.md)).
- **The result:** bacteria of the army alive after a win make the Marine Snow × 1.5 ("your bacteria broke it down"); its fact line is about decomposers; after a battle with a virus the fact is about viruses.

## Shooters and melee, the side of an attack (session 7b)

The owner's playtest: "in battle you cannot see who shoots and who fights in melee; there is no way to choose the attack direction". Only the UI changed (`ui/battle.js`, `render/battle.js`, `art/units.js`, `ui/text.js`); the sim, the AI, the auto and the quick battle are as before.

- **Badges** (drawn with canvas paths, `Art.shooterMark` / `Art.meleeMark`; session 15b, owner's note 19: a bow with its arrow on blue for a shooter, a sword on red for melee — they were a target and claw scratches, which a child did not read; never a line across the whole disc, which reads as "no"): a shooter carries the bow badge with its shots left, top right of its hex (grey with 0: it then fights up close); the same badge sits on its picture in the order bar. A melee stack has no badge on the field, so the small hexes of a phone (873 × 393) stay readable: two creatures of the prototype shoot (paramecium, stentor), so the target badge stands out, and the panel names the rest.
- **The panel:** under "Your turn: X ×N" a line with the badge says "shooter, 6 shots" or "melee" (`Txt.role`); the hint below follows it: "Tap an enemy with an aim to shoot it" (with "An enemy is next to it: its shots do less damage (× 0.5)" when one is), "Tap an enemy with a sword mark to attack it, or a green hex to swim", or "Tap a green hex to swim closer to the enemy". The info line of a tapped stack names its role too, also of an enemy too far to attack.
- **Marks on the enemies** on the player's turn: one a shooter can shoot gets an amber aim (a ring with four ticks); a shot's penalty below × 1 (an enemy next to the shooter × `SHOOT_NEAR_MULT`, chitin armour) shows beside it as "×0.5", and the forecast lists that penalty first among its two reasons. One a melee stack can reach gets a red ring with a sword badge (session 15b; a claw before). There is no distance penalty in the rules.
- **The side of a melee attack** (HMM3's attack direction made for touch): the first tap on an enemy picks the hex by the shortest way (notes 2 · battle, › The attack hex below; before it, the hex nearest the tap) and draws an arrow into the enemy on every hex the stack can strike from this turn (its own hex too when it stands next to it): the chosen one bright yellow on a lit hex, the others dim. A tap (or a click) on another arrow switches the side; a tap on the enemy again or **Attack** strikes from the chosen hex. The panel says "Tap an arrow to change the side." when there is more than one. A shot and a single side need no line.
- **Outside the battle:** the confirm card and an atlas card of a creature say how it fights, with the same badge.

## Richer battles (session 9b)

The evaluator: "my 2 stacks against 1 neutral stack, 2 rounds, Auto wins; no neutral shoots, so the Arthropods' Chitin never works".

- **Neutral groups split as in HMM3.** A guard or a hunter comes on the field as up to `NEUTRAL_GROUPS` (4) stacks: one, one more for every 2 × `NEUTRAL_GROUP[level]` creatures, and one more or not from the battle's seed (`neutralGroups(army, boss, B)` in `sim/battle.js`; the creatures shared evenly, the bigger stacks first). So 5 jellyfish or 10 Hallucigenia come as 1 or 2 stacks, 25 jellyfish as 2 or 3. A group of two kinds shares the 4 places (at most 2 stacks a kind); a small group (fewer than half a `NEUTRAL_GROUP`) and the Master of the Era stay one stack. The estimate, the quick battle and the AI are the same code; after a lost battle the neutral's survivors merge back into one group on the map. Tried and dropped: "2 stacks + one for every 2 × `NEUTRAL_GROUP`" (the good bot fell from 71–75 % to 38 % on Medium for the Sea Dwellers and the Microworld) and "a stack for every `NEUTRAL_GROUP` + the seed's one" (the Arthropods won 96–100 % on Hard).
- **The neutral shooter: the sea cucumber** (`seaCucumber`, wild, level 2, 4 shots, Speed 3). Science: some sea cucumbers of today throw sticky threads (Cuvierian tubules) out of their back end at an attacker; the game lets them throw a few across the field. Sea cucumbers are relatives of sea urchins, and their tiny limestone plates are found in Ordovician rocks. Its atlas card says both. Jellyfish stay melee: their stinging cells fire only on touch (the card now says "only on touch"). Two guards near the capital carry sea cucumbers: the Chitin blueprint's (4 jellyfish + 3 sea cucumbers) and Vitamin A's (5 Wiwaxia + 4 sea cucumbers), so the shooter badges, the aim marks, Defend and the Arthropods' Chitin (−20 % from shots) matter in the first week.
- **Comfort** (a kid's HMM3 morale). When every stack of the army belongs to the Leader's kingdom (no joined strangers; session 10f: foraminifera and radiolarians count as the Microworld's own, their `kin`), each stack that can live in the battle's biome has comfort: after a move, a strike or a shot (not Defend or Wait) it has a `COMFORT_CHANCE` (10 %) chance to act once more, at most once a round, from the battle's own dice (`B.rng`, so the auto and the quick battle agree). A stack in a biome it cannot live in has no comfort (it already has the `NOTOL_*` penalties); the neutrals have none; a garrison without a Leader has none. Shown as a green heart at the bottom left of the stack, "· comfort" with the heart in the panel's role line, the line "All of one kingdom: sometimes it acts twice." in the tapped stack's info, and a green "acts again!" over the stack when it happens. The chance is small on purpose; the bots keep one-kingdom armies, so comfort is in every bot game (the table in docs/balance.md).
- **The Shell Wall on the field.** When a hunter raids a settlement with a Shell Wall (session 8a, `B.wall`), a wall of limestone blocks stands behind the player's column with a shield "+3" (the Defence of the player's stacks includes it). A line in the tapped stack's info made the panel too tall at 740 × 360, so the field's shield says it alone.

## Chapter 2: land fields, new traits, battles between realms (session 11d)

- **Land fields.** `BATTLE_OBSTACLES` gives each biome of chapter 2 its number of obstacles: the First Forest 3–5 (drawn as trunks), the Uplands 2–4 (rocks with lichen), the Tidal Coast 1–3 (pools), the Swamp 2–4 (reeds and pools), the River and the Ford 1–2 (rocks), the Great Reef 4–6, the Deep Basin 1–3, the Shelf Sea 0–2. An obstacle is the same for every side: nobody enters it.
- **Crushing bite** (`crush`): the attacker counts the target's Defence as `CRUSH_DEF` = 3 lower (never below 0). The forecast shows it as its own multiplier ("a crushing bite goes through 3 Defence × 1.14"); a hit floats "crushing bite!".
- **Web of threads** (`web`): an enemy stack next to a living root fungus has `WEB_SLOW` = 1 less Speed (at least 1). The field draws the threads; the caught stack's card says so. `B.web` is set only when a stack with the trait is in the battle, so other battles skip the check.
- **Soil bacteria from the Prototaxites**: its `spawnBacteria` calls `UNITS.prototaxites.spawn` (soil bacteria), not chapter 1's bacteria.
- **Between realms** (`shoreOf`): when the Leader and the neutral stand in different realms, the battle is "in the shallows": `B.shore` is the attacker's biome (drawn on the left part of the field), the conditions are those of the attacker's tile, the obstacles those of the defender's biome. Realms never make a stack weaker in battle.
- **The Great Dunkleosteus** (armour, crush, lunge) stands in the Shelf Sea and dies with it in the catastrophe; no starting army of chapter 2 beats it (battle-check).
- **Checks**: battle-check "session 11d" (each trait, the shore, the boss, the obstacles per land biome, chapter 1 without a shore) and 2000 random battles of chapter 2 (36 creatures, 9 biomes, the shore at random) that all end; auto = quick on the guards of chapter 2.

## Flora: rooted and slow stacks (session 12b)

- **Rooted** (`immobile`, Speed 0: Sigillaria, Lepidodendron; the wild Glossopteris): the stack never moves, but strikes an enemy next to it, strikes back and shoots if it has shots. The AI strikes a neighbour or defends. The panel says it in words: "rooted" beside how it fights when it acts, "Lepidodendron is rooted: a tree cannot move. Attack an enemy next to it, or defend." as its line (also on a tap on a hex it cannot reach, never "too far"), and its card's trait line "Rooted: it never moves …". The other Flora stacks are slow (Speed 2–3).
- **No battle stalls.** At the start of every round `standoff(B)` asks whether anybody can still reach anybody: every living stack rooted, no shots, nothing it sends out, no lunge, no enemy next to it. Then the battle ends as a **standoff** (`B.over.standoff`): both sides keep what is left, the Leader keeps its army and stays, no experience, the guard stays (the result says "Nobody could reach anybody … Trees do not walk"). Before a battle `canFight` refuses an army of only rooted creatures without shots against a guard of only such creatures, with the capital as the way out. The round limit (`BATTLE_MAX_ROUNDS`) is never reached by Flora's battles (battle-check).
- **Falling trunk** (`fallingTrunk`, the scale trees): when the last tree of a stack falls, its trunk hits `TRUNK_HEXES` = 2 hexes in a row — towards the stack that felled it when that one is next to it, else forward — each enemy stack there for `TRUNK_HP_MULT` × one tree's Health, a flat blow; a felled tree's trunk falls in turn. "the trunk falls!" floats over it.
- **Regrow** (`regrow`, Calamites): at the start of its turn it heals `REGROW_SHARE` = 10 % of the Health it lost (as the Stentor). **Resin** (`resinHeal`, Walchia): at the start of its turn each Flora stack of its side next to it heals `RESIN_SHARE` = 10 % of its Health.
- **Spore shots:** the tree fern shoots spores, Medullosa seeds (`UNITS[u].shotWord`: "shoots spores, 6 shots"); the rules are a shooter's.
- **Checks**: battle-check "session 12b" (each trait, the standoff and the fight card's refusal, the three instincts, the Nests' Sugar, the forest and its move cost), Flora against every guard of chapter 3 with three armies (base forms, developed forms with combat variants, rooted only; none by the round limit), 2000 random battles of Flora armies in chapter 3's biomes (none by the round limit), auto = quick on six guards.

## Chapter 3: flyers, the sail and the new fields (session 12d)

- **Flyers** (`fly`: Meganeura, Stenodictya): a flyer moves over stacks and obstacles to any free hex in reach, as a jet swimmer does (`overFlies(s)` = `jet` or `fly`, read by `reachOf` and the AI's `distToEnemies`); it never lands on a taken hex or an obstacle. The field draws it a fifth of a hex higher over a dark shadow. Its panel lines say "fly" ("Tap an enemy with a claw mark to attack it, or a green hex to fly there over anything in the way.", the move's button "Fly", "Too far: {unit} flies {n} hexes a turn.", on an obstacle "A flyer passes over this, but cannot land on it."). Its card's trait line: "Flies: it passes over stacks and obstacles in battle. An army of flyers crosses rivers on the map." (The map: [chapter3.md](chapter3.md) › 14, "12d as built".)
- **Sail** (`sail`, Dimetrodon): +`SAIL_SPEED` = 1 Speed in the first round only (`speedOf`), for a player's stack and a neutral alike: "Sail on its back: +1 Speed in the first round, warmed by the morning sun (scientists still argue what the sail was for)."
- **The fields of chapter 3** (`BATTLE_OBSTACLES`): Coal Swamp 3–5 (stumps of scale trees with their diamond leaf scars, pools), Shelf Sea 0–2, Crinoid Meadows 4–6 (sea lily stalks), Deep Ocean 1–3, Cold Sea 1–3 (ice floes), Upland 2–4 (conifers, lichen rocks), South 3–5 (Glossopteris trees). Every field stays open from side to side.
- **Checks**: battle-check "session 12d" (a flyer over a wall, never on a taken hex, a walker blocked, the AI's flyer over the wall, Stenodictya flies, the sail on both sides in round 1 only, the trait texts, the fields of every chapter 3 biome) and 2000 random battles of chapter 3 across the four kingdoms (flyers in about 480, sails in about 280; none by the round limit, no two stacks on one hex); auto = quick on five guards and the boss for three kingdoms × 2 seeds; the boss (`greatInostrancevia` on its lair at 35,14) and the 29 guards stand.

## The Reptiles: Bask, Tail Drop, Boom (session 13b)

- **Bask** (`INSTINCTS.bask`, L1, 2 Sugar, one of your stacks): `s.bask = 1`; `speedOf` adds 2 and `attackOf(s)` (sim/combat.js, the Attack that `attDefFactor` and the panel read) adds 2 until the stack has acted (`bAct` clears it after its turn). Used on the active stack, it helps this turn; on another, that stack's next turn. A small sun is drawn over the stack; the panel line "Warmed by the sun: +2 Attack and +2 Speed until the end of its turn."
- **Tail Drop** (`tailDrop`, L3, 4 Sugar, one of your stacks): `s.tail = B.round`. The next strike on it in this round (a blow, a strike back, a shot) does 0 (`damage` gives the reason "it drops its tail: this strike misses"), floats "dropped its tail!" and clears the mark; a later strike lands. The mark ends with the round. A dashed yellow ring marks the stack.
- **Boom** (`boom`, L6, 6 Sugar, one of your stacks with an enemy within 2 hexes; else refused "No enemy within 2 hexes of your stacks."): every enemy stack within 2 hexes of it gets `boomTo = B.round + 1`: −2 Attack (`attackOf`) for this round and the next; `beginRound` clears it after. "Attack −2" floats over each, sound-wave arcs mark them, the panel says "Scared by a boom: −2 Attack until the end of round {r}."
- **Kin guards**: an army's `alt` is taken when the player's kingdom has a creature in it, or a creature whose `kin` is that kingdom (`neutralArmy`), so the guards of chapter 4 with a wild reptile (Proganochelys, Cynognathus, Coelophysis, Desmatosuchus) swap for the Reptiles; the Coelophysis hunters are not on the Reptiles' map (`notFor`).
- **Checks**: battle-check "session 13b" (the kingdom in chapter 4 only, the start army, the Leader, the trait, the kin alternatives, each instinct's numbers, how long it lasts, its forecast and refusal, the level gate), the Reptiles against every guard of chapter 4 with the base and the developed army (3 seeds each, none by the round limit), 2000 random Reptile battles with random instincts (none by the round limit), auto = quick on seven guards.

## Chapter 4: the creatures and the fields (session 13d)

- **No new battle trait**: the creatures of chapter 4 (the wild reptiles, the new fish, insects and plants) use the traits of chapters 1–3 (fly, crush, doubleStrike, jet, noRetaliation, pierce, rollUp, decomposer, web, spines, regrow, resinHeal, fallingTrunk, venom, lunge) and the stat labels tough, fast, immobile, shooter. `waterRoots` ([chapter4.md](chapter4.md) › 6.1) is a garrison trait (13c), not a battle one. Each has its own silhouette (`CH4_ANIMALS`, `CH4_PLANTS` in art/units.js).
- **The fields of chapter 4** (`BATTLE_OBSTACLES`): Rift Valley 2–4 (lake pools, horsetail reeds), Lake Basin 1–3 (salt crusts), Red Desert 2–4 (dunes, red rocks), wadi 1–2 (stones), Conifer Upland 2–4 (fallen conifer logs, conifers), Polar Forest 3–5 (Dicroidium trees), Tethys 4–6 (reef corals), Boreal Sea 1–3 (floes), Panthalassa 1–3 (stones). Every field stays open from side to side.
- **The boss**: the Great Postosuchus (crushing bite) on its lair in the Red Desert; the desert stays to the end, so it can be fought until the last day.
- **Checks**: battle-check "session 13d" (the traits known, the fields, the boss, the guards' armies), the four old kingdoms against the guard rings of chapter 4 (512 battles, none by the round limit), 2000 random battles of chapter 4 (none by the round limit), auto = quick on six guards and the boss for four kingdoms × 2 seeds.

## Chapter 5: the dinosaurs (session 14b)

- **No new battle trait** ([chapter5.md](chapter5.md) › 6.1): the Reptiles' line of chapter 5 uses `fast`, `tough`, `fly`, `spines` and `crush`; every trait of chapter 5's creatures is one the battle knows.
- **One hex for every stack** (decision 2): size is the picture and the numbers. A level 5 picture taller than its box (`TALL` in art/units.js: the sauropod, 1.4 boxes) rises above its hex, its feet on the hex's floor, never wider nor lower than the box, and is lowered only as far as the field's top edge needs. The field draws in **two passes**: every picture first (top rows first, so a lower stack stands in front), then every badge (the pH dot, the count, the shots, the claw mark, the comfort heart), so a neck never covers a count.
- **The 🌑 chip**: in a chapter that has the dark, the panel of a stack that lives in it says why ("🌑 hides in a burrow underground"; `Txt.darkChip`), as the Nest's and the atlas card do.
- **Checks**: battle-check "session 14b" (the shapes drawn, no new trait, the level 5 pictures measured against their box, the two passes), the five kingdoms against every guard tier of chapter 5 (640 battles, none by the round limit), 2000 random battles of chapter 5 with the Reptiles' instincts (none by the round limit), auto = quick for the Reptiles on chapter 5's guards and the Master.

## Chapter 5: the creatures and the fields (session 14d)

- **No new battle trait**: the other kingdoms' and the wild creatures of chapter 5 use the traits the battle knows (Elasmosaurus `pierce`, the Great Tyrannosaurus `crush` and `lunge`, the Wollemi pine `resinHeal`, the sequoia `fallingTrunk`, the coccolith bloom `spawnBacteria` with its own `spawn`, coccolithophores, …). The dinoflagellate is a shooter whose word is **"shoots flashes of light"** (`shotWord: 'flashes'`, `Txt.role`). Every creature has its own silhouette (`CH5_ANIMALS`, `CH5_LINES`, `CH5_PLANTS` in art/units.js; `SHAPE_LIKE` is empty).
- **The fields of chapter 5** (`BATTLE_OBSTACLES`, the numbers of 14a; `drawObstacle`): Delta 2–4 (swamp cypress logs, reeds), Conifer Forest 2–4 (ferns, conifers), Polar Forest 3–5 (tall polar trees with frost), Gondwana Plain 2–4 (dry rocks, egg mounds), Lowland 1–3 (ferns, reeds), Chalk Sea 0–2 (white chalk shallows), Reef Shelf 4–6 (rudist cones), Polar Sea 1–3 (floes), Deep 1–3 (the sea's stones). Every field stays open from side to side.
- **The boss**: the Great Tyrannosaurus (crushing bite, lunge) on its Lair in the Conifer Forest, which stays to the end.
- **Checks**: battle-check "session 14d" (every chapter 5 shape drawn and `SHAPE_LIKE` empty; every field of the map with its own obstacle picture, its numbers, open in 30 seeds; the shooters' words; the Master at 32,9 by its Lair; each trait of chapter 5's creatures seen at work in battles of its realm's fields — the ones a random battle rarely lines up (`pierce`, `resinHeal`, `fallingTrunk`) also by hand —, every battle ended and none by the round limit; the coccolith bloom sends out coccolithophores), auto = quick for the Arthropods, the Sea Dwellers, the Microworld and Flora with their developed line of chapter 5 on seven guards of the new fields.

## Chapter 6: Together, the Mammals' instincts and the new traits (session 16d)

The details and the reasons: [chapter6.md](chapter6.md) › 9.4 and › 14 "16d as built".

- **Together** (the Mammals' battle rule, `KINGDOMS.warm.battleRule: 'together'`): +1 Attack and +1 Defence for each own stack on a neighbouring hex, at most +2 (`TOGETHER_STEP`, `TOGETHER_MAX`); a `pack` stack (the wolves) at most +3 (`PACK_EXTRA`). Every own stack counts (kin and joined wild ones too); a guard's wild Mammals do not get it. `togetherOf(B, s)` → `{ n, bonus, max }`; `attackOf(a, B)` and the new `defenceOf(t, B)` add it, and `attDefFactor(a, t, ign, B, addA)` reads both, so the battle, quick battle and the bot use one number. A side with Together starts side by side (`DEPLOY_ROWS_TOGETHER`). The field draws a warm line between two friends side by side; the panel says "Together: +2 (2 friends beside it)".
- **Instincts**: Huddle (level 1, 2 Sugar: a stack and every own stack beside it +2 Defence until its next turn, `s.huddle`), Pack Hunt (level 3, 4 Sugar: the new target kind **`enemy`**, one enemy stack −3 Defence until the round ends, `t.packTo`), Alarm Call (level 6, 6 Sugar: the new target kind **`all`**, every own stack +1 Attack and +1 Speed this round, `s.alarmTo`).
- **New traits**: `echo` (the bats, shooters with 4 dives: an enemy next to them does not cut their dive; they see a camouflaged enemy in round 1), `swift` (+2 Speed on the Steppe, the Savanna and the Prairie), `pack`, `crowd` (+1 Defence with an own stack beside it), `thickHide` (the first strike on it in a battle × 0.5; the draft's `tough`), `squeeze` (the struck stack passes its next turn, `t.held`; never the Master), `filter` (in the Polar Sea, the Coastal Sea and the Shelf: +10 % of its Health at the start of its turn), `raid` (+2 Attack on a stack that has not moved, `s.moved`), `nest` (+2 Defence while it has not moved), `feed` (each own hurt stack beside it gets back 1 creature at the start of its turn), `ambush` (the Great Smilodon: its first strike goes through all Defence). A hit's multipliers name them (`ambush`, `raid`, `hide`) and `B.learned` keeps them; the float words "held", "ambush!", "raid!", "thick hide!".
- **The fat blueprint** gives warm creatures +1 Health (`warmHp`, `battleStack`).
- **The boss**: the Great Smilodon (`ambush`, `crush`, `lunge`) with four Smilodons on its lair by La Brea, 37,15.
- **Checks**: battle-check "session 16d" (section 5k: each trait in a small hand-made battle, Together 0 / 1 / 2 / 2 with 0–3 friends and 3 for the wolves, kin counted, wild not, the instincts' effects, ends and Sugar; random chapter 6 battles with the Mammals' instincts and fat, none by the round limit; auto = quick for the six kingdoms on chapter 6's guards and the Master).

## The attack hex and the fight card (notes 2 · battle)

The owner's notes 2 ([docs/owner-notes-2.md](../docs/owner-notes-2.md)): "in battle, when I tap a target, offer the attack by the shortest way: now my stack stands next to the target and walks around it"; "the fight card's Fight is green even when it says Expected: defeat, and a child pressed it".

- **Why it walked around.** The first tap on an enemy took the hex next to it that was nearest to the **point of the tap** (its own hex got only a small bonus). A tap on the far half of the enemy's hex, the easy place to hit on a phone, chose the hex behind the enemy, so a stack standing next to it swam round it first.
- **The attack hex** (`meleeFrom(B, s, t, reach, near)` in sim/battle.js, used by `ui/battle.js` `attackTap`): a stack already next to the target strikes from where it stands (no move); otherwise from the hex next to the target it reaches in the **fewest steps** (`reach.dist`: around obstacles and other stacks for a walker or a swimmer, over them for a flyer or a jet swimmer); ties: the hex nearest the stack in a straight line, then the one nearest the tap. A rooted stack (Speed 0) strikes only a neighbour from where it stands. A shot is unchanged. There are no two-hex creatures.
- **An explicit side** stays: the arrows on the other hexes it can strike from are drawn as before, and a tap on one switches the side (HMM3's attack direction).
- **The preview** shows exactly that before the strike: the chosen hex lit with the yellow arrow, and the way to it as white dots on the hexes it swims through (`drawWay` in render/battle.js; also for a marked move; none for a flyer's jump or a strike from where it stands).
- **The AI keeps its own choice** (sim/battleai.js: the hex with the fewest other enemies around it, then the shortest swim), so the neutrals, the auto battle, the quick battle and the bot do not change.
- **The fight card** (`UI.views.fight`): when the estimate is a defeat (no win in its quick battles, "Expected: defeat …"), **Back** is the green (primary) button and **Fight** a plain one; a win, a costly win ("Victory, but costly") and "Hard to say" keep Fight green. Back stays the Space / Enter default in both cases (rule 10). A hunter's forced attack has no Back and is unchanged. The scripted players find Fight by `data-act="fight"`, never by the green class.
- **Checks**: battle-check section 5m "notes 2 · battle" (next to the target: no move even with a tap on the far side, and the strike leaves it in place; two hexes away: the nearest free hex, one step; an obstacle between: 2 steps beside it, never the far side; a flyer; a rooted stack; the source of the input and of the card's buttons); `SHOTS_PART=n2bat` in tools/shots.js (real taps, EN RU SV at 873 × 393 and 740 × 360).
