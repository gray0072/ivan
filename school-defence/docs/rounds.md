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

| Finding (playtest 2b: days 15–30 at f22a7346) | Criterion | State |
|---|---|---|
| A tap on a boss's face or body opens the card of the post under it: only 9–15 of 27 taps give a stone; the finale can be lost while tapping the Mayor | 2 | done in 5c |
| The Mayor's balloons: the hint says to stone them, 2 of 8 can be hit | 2 | done in 5c |
| A boss that gets in takes all lives: said nowhere; the lost screen then blames a bucket in another lane | 2 | done in 5c |
| Easy: zombies and bosses have more health than on Medium on 25 of 30 days (`easy` in data/days.js up to 1.5) | 3 | done in 5d |
| Day 15 is a wall without desks in front of the boss; the trick is never shown | 2 | done in 5c |
| The cure lasts 12–13 s and nearly nobody but the Mayor is left to cure | 1 | done in 5d |
| Day 28: two minutes without a decision after everything is spent | 1 | done in 5d |
| The Circus's target lies under the posts, the flying one is lost in the foam | 2 | done in 5c |
| Rebuilding a barricade (275) is out of reach when it is needed | 3 | done in 5d |
| The card with the masteries covers three lanes while the game goes on; "1 stars short" | 2 | done in 5c |

Not to be lost (2b): the picture stays clear in chaos (the stone sign with its ring, the eyes in the dark, the red lane), the jokes everywhere, the ending.

| Finding (playtest 2a: days 1–14 at f22a7346; 15 days played, a script with real taps) | Criterion | State |
|---|---|---|
| Easy day 5 is lost 3 of 3 by a child who throws a stone every 5 s: zombies tougher than on Medium | 3 | done in 5d |
| The lost screen says "nobody was on guard here" about a lane whose posts were broken | 2 | done in 5c |
| Days 12–13 on Medium jump in difficulty (four tries lost in wave 5) | 3 | done in 5d |
| The same zombie has 64–173 health on days 1–12 without a sign: day 10 weak, day 11 strong | 3 | done in 5d |
| The last wave is the longest: 168 s on day 14, a few Big Guys pushed around with stones | 3 | done in 5d |
| Parts for many posts or a ready teacher are not noticed: the hint comes once | 2 | done in 5c |
| Day 14: the build cards look usable; "hold your finger down" comes at 45 s | 2 | done in 5c |
| The briefing of day 11 cuts the advice at 873 × 393; the Soapy Floor card says "Upgrade" without what it gives | 2 | done in 5c |
| From day 7 a crowd with Big Guys hides the lane above, desks and numbers ("+++11+198") | 2 | done in 5e |
| Days 1 and 2 have one card: nothing to choose | 1 | open |
| The same joke comes back on several days of week 1 | 5 | done in 5c |

Not to be lost (2a): signs that need no reading (the red lane, the broken heart, the ring), the humour, a new thing nearly every day, the kind way to lose.

| Finding (playtest 3: the bosses and the finale at fa1353ab; the last one before the release) | Criterion | State |
|---|---|---|
| The caretaker's mop saves no life: the next zombie comes through the open door a second later | 3 | done: the door is slammed |
| The hint of the cure hides the counter of the doses for half of it | 2 | done: 8 doses, then the counter |
| Boss briefings: two sentences without a full stop between | 5 | done |
| The red sign of a boss at the door stays during the cure; "Wave cleared" after a lost day | 2 | done |
| The lost screen after a boss repeats the advice the player followed; it does not say how close it was (the Mayor had 1 % left) | 2 | done in 5e |
| With a card picked, 2–7 white cells behind a boss throw a stone instead of building | 2 | done in 5e |
| Day 30: the hint about balloons comes while the Mayor is two eyes in the dark | 2 | done in 5e |
| Day 28 says nobody pays, but "Next wave" pays and a slammed door too | 2 | done in 5e |
| Day 20: the posts picked by default have no Desk Wall, the lost screen advises it | 2 | done in 5e |
| The cured Mayor is seen for 1–2 s only before the results | 1 | done in 5e |
| Day 24, 38 zombies in the yard (crowd-check): 88 % of the taps reach the zombie that is seen, the goal is 90 %; bucket zombies at a barricade lean over the post behind it and the tap opens the post | 1 | open |

Not to be lost (3): the red ring, a stone and "Stopped!"; the hints that teach (the desk before a boss turned a loss into a win); the last morning and the ending.

## Rounds

| N | Changed | Before → after | Accepted |
|---|---|---|---|
| 1 | Clarity (5a): 15 findings of playtest 1 | a tap on a zombie at the door bought a repair → always throws a stone; banners and hints covered lanes → 0 (`play-check` watches it) | yes; the next blind playtest judges |
| 2 | Balance (3c), the *human* bot | Medium 86 → 93 % won, days of 6–9 and 11 min → 153 min for all 30 (day 30: 7.2), no single post wins (3 days at the edge), Easy without danger → danger in half of the games | yes; not met: Medium is safe on 18 days |
| 3 | Texts read (5b) | Russian 67 and Swedish 110 lines corrected | yes; a native Swede has not read them |
| 4 | Fair numbers (5d) | Easy: more health than Medium on 25 days → on none (a check holds it); a child who throws every 5 s wins Easy day 5: 50 → 100 %; the cure 12 s with nobody → 24–28 s with a crowd; a Walker's health jumps by up to 2.5 times → 25 % a day | yes; not met: Medium is safe on 20 days |
| 5 | Bosses and the lost day (5c) | taps on a boss that throw a stone: 9–15 of 27 → 27 of 27; the balloons of the Mayor 2 of 8 → 8 of 8; "a boss that gets in ends the day" is said at five places; advice only about what the player has (926 lines checked) | yes; the last test before the release judges |
| 6 | The last test before the release: the mop and four small things | of 303 taps on bosses 291 gave a stone and none a card by mistake; all 71 taps of the cure a dose; the mop: a life lost 0–1.5 s after it → the lane asleep | yes; the first release |
| 7 | A readable crowd, a lost day that helps (5e) | taps that hit the zombie seen there, at the fullest moments of days 12–28: 54–71 → 95–99 %; numbers on top of each other 6–34 pairs → 0; the lost screen says how close it was | yes |
| 8 | Medium is a real try, shorter days (5f) | *human* on Medium: days 4–30 won 10 of 10: 17 → 12 of 27, danger in 52 → 73 % of the games; the month 148 → 140 min, usual days ≤ 5.5 min | yes; not met: 12 days still always won, a player who saves parts wins 10 % at the first try |

**Stopped by the owner on 2026-12-30 after round 8.** What is left stands in the backlog as "open", and in docs/balance.md under the goals not met. Never checked: a real phone, the sounds by ear, a real child, a native Swede.

## Tried and rejected
