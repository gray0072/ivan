# 6. Battle

> Part of [SPEC.md](../SPEC.md). A Russian copy: [battle_RU.md](battle_RU.md) (not kept in sync).

## Field

- A field of **9 × 7** hexes (`BATTLE_W`, `BATTLE_H`) fits whole on a phone in landscape (844 × 390). The player's army stands on the left, the neutrals on the right, one stack per hex.
- Obstacles depend on the biome: corals and sponges on the reef, chimneys at the vents. They are placed from the battle's seed.
- A stack is one figure with the number of creatures. A coloured dot shows the pH, a digit the level. An icon shows the food-chain link. A shooter carries a target badge with its shots left (session 7b, below).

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

- **Badges** (drawn with canvas paths, `Art.shooterMark` / `Art.meleeMark`): a shooter carries a target of red and white rings with its shots left, top right of its hex (grey with 0: it then fights up close); the same badge sits on its picture in the order bar. A melee stack has no badge on the field, so the small hexes of a phone (873 × 393) stay readable: two creatures of the prototype shoot (paramecium, stentor), so the target badge stands out, and the panel names the rest.
- **The panel:** under "Your turn: X ×N" a line with the badge says "shooter, 6 shots" or "melee" (`Txt.role`); the hint below follows it: "Tap an enemy with an aim to shoot it" (with "An enemy is next to it: its shots do less damage (× 0.5)" when one is), "Tap an enemy with a claw mark to attack it, or a green hex to swim", or "Tap a green hex to swim closer to the enemy". The info line of a tapped stack names its role too, also of an enemy too far to attack.
- **Marks on the enemies** on the player's turn: one a shooter can shoot gets an amber aim (a ring with four ticks); a shot's penalty below × 1 (an enemy next to the shooter × `SHOOT_NEAR_MULT`, chitin armour) shows beside it as "×0.5", and the forecast lists that penalty first among its two reasons. One a melee stack can reach gets a red ring with a claw badge. There is no distance penalty in the rules.
- **The side of a melee attack** (HMM3's attack direction made for touch): the first tap on an enemy picks the hex nearest the tap, as before, and draws an arrow into the enemy on every hex the stack can strike from this turn (its own hex too when it stands next to it): the chosen one bright yellow on a lit hex, the others dim. A tap (or a click) on another arrow switches the side; a tap on the enemy again or **Attack** strikes from the chosen hex. The panel says "Tap an arrow to change the side." when there is more than one. A shot and a single side need no line.
- **Outside the battle:** the confirm card and an atlas card of a creature say how it fights, with the same badge.
