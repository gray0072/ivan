# 6. Battle

> Part of [SPEC.md](../SPEC.md). A Russian copy: [battle_RU.md](battle_RU.md) (not kept in sync).

## Field

- A field of **9 × 7** hexes (`BATTLE_W`, `BATTLE_H`) fits whole on a phone in landscape (844 × 390). The player's army stands on the left, the neutrals on the right, one stack per hex.
- Obstacles depend on the biome: corals and sponges on the reef, chimneys at the vents. They are placed from the battle's seed.
- A stack is one figure with the number of creatures. A coloured dot shows the pH, a digit the level. An icon shows the food-chain link.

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
