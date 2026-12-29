# School Defence: tests and improvements in rounds

The memory of session 5 of [spec/plan.md](../spec/plan.md): what was found, what was changed, what was rejected. Kept by the coordinator.

Goal: a child of 8–12 plays all 30 days with pleasure and shows the game to a friend; the parent beside them smiles.

## Criteria

| # | Criterion | How it is checked | Good enough |
|---|---|---|---|
| 1 | It is fun: danger, decisions, small rewards | a blind playtest (a fresh agent, real taps), the bot's figures of `docs/balance.md` | no "boring" stretch longer than a day; a decision in every day |
| 2 | Always clear what happens and what to do | a blind playtest on 873 × 393; `overlap-check.js` | nothing covers a zombie, a lane or a button when it matters; 0 problems |
| 3 | Fair and the right length | `day-bot.js`, 30 days × 3 levels | the goals of session 3c |
| 4 | Works: no errors, smooth on a phone | `run-order.sh`, `play-check.js`, `speed-check.js` | clean; under 6 ms at 40 zombies |
| 5 | Funny and right in three languages | readers of each language | no wrong line |

## Backlog

| Finding (playtest 1: days 1–6 at a52572ba, before the range of shooters) | Criterion | State |
|---|---|---|
| Easy has no danger for six days: 3 stars without stones, walls or upgrades | 1 | done in 3c |
| A tap on a zombie in a broken door buys a repair for 100 parts: the button lies on the zombie | 2 | done in 5a |
| The top lane is cut by the HUD: heads and health bars are not seen | 2 | done in 5a |
| Banners and hints cover the lane they are about | 2 | done in 5a |
| Lanes are named by numbers that are not on the yard | 2 | done in 5a |
| The lost screen says "more posts there" when the reason was the kind of zombie (buckets against chalk) | 2 | done in 5a |
| Zombies of a lane stand inside each other and look like one | 2 | done in 5a |
| "Wave cleared" while the next wave is already in the yard reads as "you are safe" | 2 | done in 5a |
| A second tap on the picked card switches it off without a word; a beginner does it after the first build | 2 | done in 5a |
| The Teachers tab says "all is yours" when nothing is on sale yet | 2 | done in 5a |
| One post, two Russian names (меломёт, метатель мела); the balloon post's card shows level 2 | 5 | done in 5a |
| The briefing advises posts the player does not have yet; repeats the joke about clear weather every day | 2 | done in 5a |
| Nothing invites to the upgrades after day 2 | 1 | done in 5a |
| Every stone sounds the same at full volume, 200–340 a day | 4 | done in 5a |
| The intro says the town came on Tuesday, day 1 is "Monday morning" | 5 | done in 5a |
| Zombie bubbles could come a little more often | 5 | done in 5a |

Not to be lost (the same playtest): the humour, the look and the intro, the gentle first day with "a new thing, then its answer".

## Rounds

| N | Changed | Before → after | Accepted |
|---|---|---|---|
| 1 | Clarity (5a): 15 findings of playtest 1 | a tap on a zombie at the door bought a repair → always throws a stone; banners and hints covered lanes → 0 (`play-check` watches it) | yes; the next blind playtest judges |
| 2 | Balance (3c), the *human* bot | Medium 86 → 93 % won, days of 6–9 and 11 min → 153 min for all 30 (day 30: 7.2), no single post wins (3 days at the edge), Easy without danger → danger in half of the games | yes; not met: Medium is safe on 18 days |
| 3 | Texts read (5b) | Russian 67 and Swedish 110 lines corrected | yes; a native Swede has not read them |

## Tried and rejected
