# School Defence: the balance

Part of [SPEC.md](../SPEC.md). What the numbers should give, what they give now, and which number does what. Measured with `node school-defence/tools/day-bot.js`; `--check` compares it with the goals (part of `tools/run-order.sh`), `--edge` shows how wide the middle ground of a day is, `--margin` how far it is from its edge, `--ways` whether one way wins everything.

## The players of the bot

`tools/bot-players.js`. They use only the public functions of `sim/`. A day starts with the upgrades that the stars earned so far would have bought; `--campaign` plays day after day with the stars really earned.

- **nothing**: builds nothing, throws nothing.
- **simple**: Chalk Throwers lane by lane, a stone every 1.6 s at the zombie nearest the school. No levels, walls, repairs, teachers, early waves. On Easy it stands for a child of eight who only builds and hardly throws.
- **child**: eight years old, with real fingers (session 5d: a blind playtest lost day 5 on Easy three times of three while *simple*, with a stone every 1.6 s, won it). Like *simple*, but an action in 1.5 s, a stone every 5 s, a Desk Wall now and then, every second repair forgotten, one teacher and that one only when somebody is nearly in. **Days 1–10 on Easy are tuned for this one.**
- **good**: looks at the zombies in each lane, picks the posts that do most for their parts against what comes that day, builds walls before a pack of running ones, levels, takes masteries, repairs, uses teachers on packs, interrupts with stones, calls the next wave when it is calm. One action in 0.7 s; it never blinks, a good human player is somewhat below it.
- **human**: a child of ten who likes the game. Plays like *good*, but looks at the yard once in 1.2 s, reacts 0.6 s late, acts half as often, throws at the wrong zombie one time in four, forgets every second repair, picks masteries, teachers and one post of the six at random, likes the post that is new today, and is a third better or worse from day to day. **The days are tuned for this one.**

Restrictions follow after a plus: `good+only:chalk`, `human+no:teachers`, `human+no:stones`, `human+no:desk`, `human+saves:a` (never spends the last third of what the day gave so far: a player who saves and waits), `human+with:band`, `human+a:band` and `human+b:band` (takes that post to its first or second mastery).

## Goals

| Player | Easy | Medium | Hard |
|---|---|---|---|
| nothing | loses every day from day 2; one star at most on day 1 | the same | the same |
| simple | wins days 1–12 (80 % and more) | wins the first days | loses most of the time from day 5 |
| child | wins days 1–10 (80 % and more), each within three tries | — | — |
| human | wins ≥ 97 %, 2.3–3.0 stars, a moment of danger in at least 40 % of the games of days 3–30, on every day fewer lives lost than on Medium | wins 65–95 % of each day at the first try, 2–2.5 stars, always within three tries | is not made for it |
| good | wins all | wins all | wins 55–95 % |

- **A moment of danger**: a zombie within 1.5 cells of the school or a barricade below half.
- **Easy is easier in every number a player can see** (`sim-check.js`, all 30 days): no zombie and no boss has more health than on Medium, no wave has more of them, there are never fewer parts, more lives. Until session 5d the days had an `easy` factor of up to 1.5 on the health, to get a moment of danger into 80 % of the games. A family goes to Easy because of a boss, and met a tougher one: day 25 had a Circus of 11,183 instead of 7,455. That promise is worth more than the danger, so its goal is 40 % now, and the danger may come only from how the waves come: `pack`, the lanes, less help from the slammed door.
- **The same zombie is as strong as yesterday, or nearly**: the health of a Walker changes by at most about 25 % from one day to the next, after a boss it may fall by 30 % (`sim-check.js`, all three levels; it was 64 on day 10 after 140 on day 9, and 234 on day 15 after 148). How hard a day is comes from how many and in which shape.
- **The end of a day**: few Big Guys in the last wave, they only get pushed around with stones.
- **The length** (*human*, Medium, × 1): days 1–2 1.5–3 minutes, usual days 3–5.5, a boss day up to 6.5, day 30 up to 8, all of them 160 at most.
- **The yard is alive**: the first zombie walks in at once, never more than 4 s without one on day 1; at most about 30 at once on days 1–14, 40 later; the mean place where zombies are knocked out is x 3–6.5 (0 is the school, 9 the gate).
- **No single way wins**: no post alone wins a day of weeks 3–5 more than half of the time, nor does playing without teachers, or without stones. Every post is built when a player picks by what comes; both masteries of a post are worth taking.
- A week gets harder slowly, with a relief after the boss (6, 11, 16, 21, 26).

**What `--check` allows.** It plays 1–5 games of a day (`CHECK_SEEDS`), so the goals of a month are compared as they stand above and a single day is looser:

| Goal | `--check` |
|---|---|
| *human*, Easy: ≥ 97 % won, stars ≥ 2.3, danger ≥ 40 % | the same over all days, but danger ≥ 35 % (84 games give ± 5 %; its own seeds show 39 %); a single day ≥ 66 % won (one game of three may be lost) |
| *human*, Easy loses fewer lives than on Medium | the same over all days; a single day up to 2.5 more |
| *human*, Medium: 65–95 % won | 65–96 % over days 5–30; a single day ≥ 33 % |
| *human*, Medium: 2–2.5 stars | 1.8–2.7 over days 5–30 |
| *good* wins all on Medium, 55–95 % on Hard | all, with 2 stars at least; on Hard over days 5–30 |
| *simple*, Easy: ≥ 80 % of days 1–12 | one game of two |
| *child*, Easy: ≥ 80 % of days 1–10 | the same over the ten days; a single day ≥ 60 % (5 games) |
| the length: 5.5, 6.5 with a boss, 8 on day 30 | 7, 7.8 (also day 28), 8.8; days 5–30 together 160 minutes |
| health, numbers and parts on Easy | not here: `sim-check.js`, exact, all 30 days |

## The table (10 seeds that the days were not tuned on: 1401–1410)

Won · mean stars · lives lost. Danger is the share of the games with a moment of it; the last columns are of *human* on Medium. The columns of Hard are from the seeds 1101–1110, those of *child* from a campaign of 12 games.

| Day | human: Easy | danger | Medium | danger | Hard | good: Medium | Hard | child: Easy | simple: Easy | Medium | Minutes | After the last zombie, s | Most zombies | x of the knock-outs |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 100 % · 3.0★ · −0.0 | 0 % | 100 % · 3.0★ · −0.0 | 20 % | 100 % | 100 % · 3.0★ | 100 % · 1.5★ · −2.5 | 100 % · 3.0★ | 100 % · 3.0★ | 100 % | 2.1 | 48 | 19 | 5.0 |
| 2 | 100 % · 3.0★ · −0.0 | 0 % | 100 % · 2.9★ · −0.1 | 30 % | 100 % | 100 % · 2.9★ | 100 % · 2.8★ · −0.2 | 100 % · 2.4★ | 100 % · 2.9★ | 100 % | 2.3 | 35 | 25 | 5.1 |
| 3 | 100 % · 2.3★ · −1.3 | 90 % | 100 % · 2.1★ · −1.2 | 90 % | 50 % | 100 % · 2.7★ | 100 % · 1.7★ · −2.4 | 100 % · 2.0★ | 100 % · 2.0★ | 100 % | 2.9 | 28 | 28 | 4.8 |
| 4 | 100 % · 2.4★ · −0.9 | 80 % | 100 % · 2.4★ · −1.1 | 60 % | 70 % | 100 % · 3.0★ | 100 % · 2.3★ · −1.0 | 100 % · 1.6★ | 100 % · 2.0★ | 100 % | 3.5 | 34 | 28 | 5.1 |
| 5 | 100 % · 3.0★ · −0.0 | 20 % | 100 % · 2.5★ · −0.8 | 70 % | 60 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 100 % · 2.0★ | 100 % · 2.0★ | 80 % | 3.5 | 35 | 28 | 4.8 |
| 6 | 100 % · 2.3★ · −1.2 | 100 % | 100 % · 2.0★ · −2.4 | 100 % | 30 % | 100 % · 3.0★ | 100 % · 1.7★ · −2.1 | 100 % · 2.0★ | 100 % · 2.0★ | 80 % | 4.0 | 58 | 21 | 4.6 |
| 7 | 100 % · 2.8★ · −0.2 | 30 % | 100 % · 2.9★ · −0.1 | 10 % | 100 % | 100 % · 2.6★ | 100 % · 2.6★ · −0.5 | 83 % · 1.2★ | 80 % · 1.2★ | 0 % | 5.6 | 36 | 28 | 5.4 |
| 8 | 100 % · 2.6★ · −0.4 | 70 % | 100 % · 2.0★ · −1.6 | 100 % | 60 % | 100 % · 3.0★ | 80 % · 1.5★ · −2.2 | 100 % · 1.0★ | 100 % · 1.0★ | 0 % | 4.8 | 64 | 28 | 5.4 |
| 9 | 100 % · 2.6★ · −1.1 | 40 % | 100 % · 2.1★ · −1.3 | 80 % | 0 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 83 % · 0.9★ | 100 % · 1.1★ | 0 % | 5.2 | 28 | 28 | 5.3 |
| 10 | 100 % · 2.7★ · −0.7 | 70 % | 90 % · 1.9★ · −2.5 | 100 % | 20 % | 100 % · 3.0★ | 70 % · 1.9★ · −1.9 | 83 % · 1.4★ | 100 % · 1.4★ | 60 % | 5.0 | 85 | 32 | 5.4 |
| 11 | 100 % · 2.9★ · −0.1 | 90 % | 100 % · 2.2★ · −1.4 | 100 % | 40 % | 100 % · 3.0★ | 100 % · 2.5★ · −0.7 | — | 100 % · 1.0★ | 0 % | 4.4 | 16 | 28 | 5.8 |
| 12 | 100 % · 3.0★ · −0.0 | 30 % | 100 % · 3.0★ · −0.0 | 0 % | 70 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | — | 100 % · 1.3★ | 0 % | 4.5 | 34 | 28 | 6.1 |
| 13 | 100 % · 2.9★ · −0.1 | 30 % | 100 % · 2.8★ · −0.4 | 10 % | 50 % | 100 % · 3.0★ | 90 % · 2.1★ · −2.1 | — | 80 % · 0.8★ | 0 % | 4.3 | 46 | 28 | 6.0 |
| 14 | 100 % · 2.7★ · −0.5 | 80 % | 100 % · 2.3★ · −1.3 | 100 % | 20 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | — | 100 % · 1.0★ | 0 % | 5.5 | 101 | 28 | 5.4 |
| 15 | 100 % · 2.6★ · −1.4 | 40 % | 100 % · 2.8★ · −0.4 | 40 % | 10 % | 100 % · 3.0★ | 70 % · 1.9★ · −2.2 | — | 0 % · 0.0★ | 0 % | 5.4 | 67 | 38 | 5.4 |
| 16 | 100 % · 2.3★ · −1.9 | 60 % | 90 % · 2.1★ · −2.4 | 40 % | 0 % | 100 % · 3.0★ | 100 % · 2.2★ · −2.0 | — | 20 % · 0.2★ | 0 % | 4.9 | 50 | 38 | 5.1 |
| 17 | 100 % · 2.7★ · −0.9 | 40 % | 90 % · 2.7★ · −0.8 | 10 % | 10 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | — | 0 % · 0.0★ | 0 % | 5.1 | 31 | 38 | 5.6 |
| 18 | 100 % · 2.8★ · −0.9 | 30 % | 80 % · 2.3★ · −1.7 | 50 % | 10 % | 100 % · 3.0★ | 90 % · 2.7★ · −0.6 | — | 0 % · 0.0★ | 0 % | 5.4 | 44 | 38 | 5.1 |
| 19 | 100 % · 2.8★ · −0.8 | 30 % | 100 % · 2.7★ · −0.7 | 40 % | 0 % | 100 % · 3.0★ | 80 % · 2.2★ · −1.7 | — | 0 % · 0.0★ | 0 % | 5.7 | 42 | 38 | 5.5 |
| 20 | 100 % · 2.9★ · −0.1 | 10 % | 100 % · 2.6★ · −1.0 | 40 % | 40 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | — | 0 % · 0.0★ | 0 % | 5.6 | 76 | 38 | 5.4 |
| 21 | 100 % · 3.0★ · −0.0 | 20 % | 80 % · 2.2★ · −2.0 | 60 % | 30 % | 100 % · 3.0★ | 70 % · 2.1★ · −1.8 | — | 0 % · 0.0★ | 0 % | 5.5 | 39 | 38 | 5.3 |
| 22 | 100 % · 2.4★ · −2.1 | 60 % | 70 % · 2.1★ · −2.7 | 30 % | 0 % | 100 % · 3.0★ | 70 % · 1.9★ · −2.3 | — | 10 % · 0.1★ | 0 % | 5.3 | 42 | 38 | 5.4 |
| 23 | 100 % · 2.5★ · −1.3 | 50 % | 100 % · 2.3★ · −2.2 | 40 % | 0 % | 100 % · 3.0★ | 90 % · 2.7★ · −0.7 | — | 0 % · 0.0★ | 0 % | 5.7 | 56 | 38 | 5.4 |
| 24 | 100 % · 2.9★ · −0.4 | 10 % | 90 % · 2.3★ · −2.1 | 50 % | 0 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | — | 0 % · 0.0★ | 0 % | 5.9 | 42 | 38 | 5.0 |
| 25 | 100 % · 2.9★ · −0.5 | 10 % | 90 % · 2.3★ · −1.9 | 30 % | 0 % | 100 % · 3.0★ | 90 % · 2.7★ · −0.7 | — | 0 % · 0.0★ | 0 % | 7.1 | 76 | 40 | 5.3 |
| 26 | 100 % · 2.9★ · −0.2 | 10 % | 90 % · 2.2★ · −2.5 | 70 % | 20 % | 100 % · 3.0★ | 70 % · 1.9★ · −2.5 | — | 0 % · 0.0★ | 0 % | 4.6 | 55 | 38 | 5.6 |
| 27 | 100 % · 2.9★ · −0.1 | 50 % | 100 % · 2.8★ · −0.5 | 30 % | 20 % | 100 % · 3.0★ | 100 % · 2.9★ · −0.2 | — | 0 % · 0.0★ | 0 % | 5.7 | 63 | 38 | 5.6 |
| 28 | 100 % · 2.8★ · −0.4 | 40 % | 100 % · 2.1★ · −2.5 | 70 % | 10 % | 100 % · 3.0★ | 100 % · 2.4★ · −1.1 | — | 0 % · 0.0★ | 0 % | 6.0 | 85 | 38 | 5.1 |
| 29 | 100 % · 3.0★ · −0.0 | 0 % | 100 % · 2.8★ · −0.8 | 10 % | 20 % | 100 % · 3.0★ | 100 % · 2.8★ · −0.5 | — | 0 % · 0.0★ | 0 % | 5.4 | 56 | 42 | 6.0 |
| 30 | 100 % · 3.0★ · −0.0 | 40 % | 90 % · 2.7★ · −0.9 | 40 % | 10 % | 100 % · 3.0★ | 90 % · 2.7★ · −0.7 | — | 0 % · 0.0★ | 0 % | 7.2 | 19 | 38 | 5.6 |
| **all** | 100 % · 2.75★ | 44 % (from day 3) | 95 % · 2.44★ | 52 % | 32 % | 100 % · 2.97★ | 92 % · 2.42★ | 95 % | 46 % | 21 % | **148 in all** | 50 | | 5.4 |

In a campaign (6 seeds, a lost day is tried again) *human* on Medium wins 97 % at the first try and every day within two, on Easy 100 % at the first try. *child* on Easy (12 seeds) wins 95 % of days 1–10 at the first try and every one within two.

**Known, and where the goals are not met:**

- *human* on Medium is over the ceiling of 95 % on many days: 20 of 30 were won ten times of ten, though most of them with lives lost and a moment of danger. Really safe (nearly always three stars) are days 7, 12, 13, 15 and 29. Two of them on purpose: days 12 and 13 were made softer for a player who spends slowly.
- *human+saves:a* on Medium wins days 12 and 13 in about 6 games of 10 now (day 12 in none of ten before), day 11 in 8 and day 14 in all; **day 15 it still loses always**: with a third of the parts kept there are two posts in the yard when the runners come. More parts, a weaker boss and longer breaks did not help it, and *human* wins that day easily.
- Fewer lives are lost on Easy than on Medium on 25 of 30 days and in the mean (0.6 against 1.3 a day); on days 3, 7, 15, 17 and 19 the ten games gave up to one life more. On an earlier set of ten seeds, one boss day of Easy in ten was still lost (20, 25, 30): their packs were made smaller after that and day 30 weaker.
- *child* meets its goal by the days together; days 7, 9 and 10 are at 83 %, just at the edge. From day 15 on chalk alone does not win on Easy either.
- Longer than wished on Medium: days 23, 24, 27 and 28 (5.7–6.0 minutes) and the Circus (7.1). Day 30 lasts 7.2 with a cure of about 24–28 s.
- Day 29 can have 41–46 zombies in the yard: the bosses and what they let out do not wait at the gate.
- *human* wins about a third of the days on Hard, few after day 22: Hard is for adults. *good* on Hard is above its 95 % on a good half of the days.

## One way to win everything

Won by *human* on Medium when it is allowed only one post (`only:`), no teachers or no stones; 6 seeds, so ± 20 %.

| | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| (free) | 83 | 100 | 83 | 67 | 83 | 83 | 83 | 67 | 67 | 83 | 83 | 83 | 100 | 100 | 100 | 100 |
| no:teachers | 33 | 33 | 17 | 50 | 33 | 50 | 50 | 50 | 17 | 17 | 0 | 83 | 83 | 50 | 67 | 100 |
| no:stones | 67 | 17 | 0 | 0 | 33 | 67 | 67 | 0 | 33 | 17 | 17 | 0 | 67 | 33 | 17 | 0 |
| only:chalk | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| only:balloon | 0 | 50 | 83 | 0 | 17 | 0 | 17 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| only:tennis | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 0 | 0 | 0 | 0 | 17 | 0 | 0 | 0 | 0 |
| only:books | 17 | 33 | 17 | 0 | 33 | 0 | 0 | 33 | 0 | 0 | 0 | 0 | 50 | 17 | 0 | 0 |
| only:static | — | 0 | 17 | 0 | 50 | 0 | 0 | 0 | 33 | 33 | 0 | 0 | 17 | 0 | 0 | 0 |
| only:band | — | — | — | 17 | 33 | 0 | 83 | 17 | 17 | 67 | 0 | 0 | 33 | 17 | 0 | 0 |
| only:drone | — | — | — | — | — | — | — | 33 | 0 | 0 | 0 | 33 | 17 | 0 | 0 | 17 |
| only:foam | — | — | — | — | — | — | — | — | — | 33 | 0 | 33 | 0 | 0 | 0 | 0 |

Without stones two of three late days are lost, without teachers half of them. A single post wins nothing on most days; above half are the balloons alone on day 17 and the band alone on days 21 and 24. Without teachers more than half is still won on days 26, 27, 29 and 30.

The figures below this line (what is built, the masteries, the card of the day) are from session 3c, before the changes of 5d.

**What is built** (*good* and *human* choose by what comes; share of the games of a day with at least one): the School Band in more than half of the games on 13 days (*good*) and 13 days (*human*); the Drone Pad in more than half of the games on 6 days (*good*) and 5 days (*human*); the Foam Volcano in more than half of the games on 6 days (*good*) and 5 days (*human*).

**The masteries**: *human* on Medium when it takes a post to its mastery A or B as soon as it can, won on six days between 17 and 30 (spending so much on one post costs days, the dearer the post the more: compare A with B, not the posts with each other).

| Post | A | B |
|---|---|---|
| chalk | 46 % · 1.02★ | 54 % · 1.27★ |
| desk | 83 % · 2.25★ | 69 % · 1.83★ |
| balloon | 88 % · 2.54★ | 88 % · 2.54★ |
| soap | 83 % · 2.17★ | 85 % · 2.25★ |
| tennis | 19 % · 0.46★ | 17 % · 0.40★ |
| books | 21 % · 0.33★ | 27 % · 0.54★ |
| static | 75 % · 2.04★ | 73 % · 2.00★ |
| band | 85 % · 2.38★ | 81 % · 2.25★ |
| drone | 38 % · 0.88★ | 35 % · 0.92★ |
| foam | 52 % · 1.15★ | 50 % · 1.17★ |

## The card of the day

*human* on Medium with the new card and without it. Without the stones day 5 is lost, without the free catapults day 7; without soap day 8 and without the Ball Launcher day 12 cost two or three lives more, without books day 13 one. On the other days this player does about as well without the new card: on days 3, 4, 6, 9 and 11 more throwers do the same, from day 16 on nine other posts can take its place. The numbers understate the walls and the soap, because the player puts them up late: in a scene set by hand two Soapy Floors stop a pack of 10 runners or 9 jumpers that five Chalk Throwers let through, a Desk Wall stops 8 runners that three Chalk Throwers do not.

| Day | Card | With it | Without it |
|---|---|---|---|
| 3 | desk | 100 % · 2.0★ · −1.8 | 100 % · 1.9★ · −2.0 |
| 4 | teachers | 95 % · 1.9★ · −2.5 | 100 % · 1.9★ · −2.5 |
| 5 | stones | 100 % · 2.5★ · −0.6 | 10 % · 0.1★ · −6.8 |
| 6 | balloon | 100 % · 2.1★ · −2.0 | 100 % · 2.0★ · −2.5 |
| 7 | balloon | 100 % · 2.5★ · −0.9 | 0 % · 0.0★ · −8.0 |
| 8 | soap | 100 % · 2.4★ · −1.4 | 95 % · 1.4★ · −4.0 |
| 9 | balloon | 95 % · 1.9★ · −2.2 | 100 % · 2.3★ · −1.2 |
| 11 | tennis | 100 % · 2.0★ · −1.9 | 100 % · 1.9★ · −2.6 |
| 12 | tennis | 100 % · 2.7★ · −0.7 | 85 % · 1.4★ · −4.0 |
| 13 | books | 95 % · 2.1★ · −2.1 | 100 % · 1.7★ · −3.4 |
| 16 | static | 100 % · 2.8★ · −0.6 | 100 % · 2.8★ · −0.6 |
| 17 | static | 95 % · 2.8★ · −0.7 | 95 % · 2.9★ · −0.4 |
| 18 | band | 90 % · 2.1★ · −2.4 | 85 % · 2.0★ · −2.7 |
| 19 | band | 95 % · 2.9★ · −0.4 | 95 % · 2.6★ · −0.8 |
| 22 | drone | 75 % · 2.1★ · −2.8 | 75 % · 2.1★ · −2.8 |
| 23 | drone | 85 % · 2.3★ · −1.9 | 85 % · 2.3★ · −1.9 |
| 24 | foam | 75 % · 2.0★ · −3.0 | 85 % · 2.5★ · −1.7 |
| 26 | foam | 95 % · 2.4★ · −1.9 | 95 % · 2.6★ · −1.1 |

## The interesting decision of a day

From `--log` of *human* on Medium:

- **Day 3**: three packs of eleven runners, each in one lane, and parts for one thing at a time: a wall in the lane they will come in, or one more thrower for all the time after.
- **Day 9**: five lanes and parts for six throwers at the start; then signs that stop straight shots in one lane and running packs in another: throw a stone at the sign, or save for the catapult, or a wall first.
- **Day 16**: 450 parts are three or four Book Towers, or a row of cheap posts with something in every lane. Whoever starts with the towers leaves one lane open until wave 3.
- **Day 22**: the football players take the first thing they run into: which cheap wall is given to them in which lane, and the stone at the right moment, while the parts want to go into drones.
- **Day 26**: running packs in all lanes with short breaks: the School Band and foam for several lanes, or one strong lane after the other; and for which pack the teachers are kept.

## Why a day used to be all or nothing, and what helped

Waves come by the clock. A player a little below the firepower a wave needs is left with some zombies, the next wave adds to them, they break posts, the firepower falls: a loss within a minute, or no loss at all. Two or three Chalk Throwers that reached the gate made it worse: they hit everybody at x 9, the yard stayed empty and all the posts fell silent together when the line broke.

| Lever | Where | What it does |
|---|---|---|
| `range` of the shooters, nobody hit beyond `COLS` | `data/posts.js` | Zombies walk through half of the yard, walls and stones get their work, where to build is a choice, days are won with lives lost |
| `SLAM_HIT`, `SLAM_LATER`, `SLAM_PARTS`, `SLAM_PARTS_DAY` | `constants.js` | The biggest one for stars. The first three lives lost in a day (eight on Easy: `slamFull`) put the whole lane to sleep and pay for new posts: lives go one by one. Later ones only wound the lane, so a lost day does end |
| health of the shooters | `data/posts.js` | Low (110): a row of one shooter without a wall falls when it is reached. This is what ended the days won with one post |
| `CROWD_MAX`, `CROWD_MAX_EARLY` | `constants.js` | A full yard keeps the next ones outside; an empty one calls them (`stepWaves`) |
| `CROWD`, `CROWD_CLOCK` | `constants.js` | The break's clock is slow while more than 12 zombies are left. At 0.3 it added 2–3 minutes to every late day; at 0.7 it still helps |
| `FALL_SHARE` | `constants.js` | A fallen post gives back half of its price: something to build again with |

Waves overlap on purpose: the break starts when the last zombie of a wave has come in, and that one walks for 45 s. "Wave cleared" therefore always comes while the next wave is in the yard.

## What each knob does

| Knob | Where | What it moves |
|---|---|---|
| `tough` of a day | `data/days.js` | The knob for one day: health of everybody, the boss too. 10 % more cost *human* about 0.4 stars |
| `easy`, `hard` of a day | `data/days.js` | The same for one level only: set last, when Medium is right. `easy` never above 1 |
| `REBUILD_SHARE` | `constants.js` | What a broken barricade gets for the first tap, and so its price: 0.5 is 25 parts at the start, 69 with Lockers, 100 with Steel shutters (it was 100, 275 and 400 for all of it: out of reach at the only moment it is needed) |
| `doses` of the Mayor, `dawn` of day 30, `CURE_TIME` | `data/`, `constants.js` | The cure: `doses` alone is its length (every stone counts for the town, whoever it reaches), the crowd is who there is to tap, `CURE_TIME` how long the Mayor needs at least |
| `slam` of a day | `data/days.js` | How hard the slammed door hits, on days 1–3: doing nothing has to be lost |
| `strong` of a day | `data/days.js` | Fewer zombies, each with more health and parts (not the bosses): how full the yard looks, nearly the same difficulty. `tough` × `strong` is the health a player sees: to smooth it, multiply `strong` by k and divide the numbers `n` by k (the gaps times k). More of it favours books and chalk, less of it splashes |
| `n`, `gap` and the lanes of a group | `data/days.js` | The shape of a day. A pack (gap 0.35–0.6 s in one lane) is what costs single lives and what walls, soap and splashes are for; the same zombies spread over all lanes (`'any'`) are much easier |
| the order inside the last wave | `data/days.js` | Big Guys first, runners last: a day ends within about 40 s after the last one came in |
| `pack` of a level or a day | `constants.js`, `data/days.js` | So many zombies of an `'any'` group walk one behind the other in one lane. The same number, health and parts, but a lane is pressed while the others are quiet (inside a pack they follow each other in `PACK_GAP` 0.4 of the group's gap): danger and single lives. The only lever for Easy that no player can call unfair; also the first one to try when Medium is too safe |
| `parts` of a day | `data/days.js` | The first two waves; its weight grows as everything is reinvested |
| `drops`, `waveBonus`, `breakTime`, `boxes`, `supplies` | `data/days.js` | The special days (7, 14, 26, 28); `breakTime` 7 or 9 on many days from 12 on: shorter days, a little harder |
| `parts` of a zombie | `data/zombies.js` | The snowball: a small change here is a big one in the last waves |
| `LIGHT_VS_ARMOUR`, `takes`, `SPLASH_EDGE` | `constants.js`, `data/zombies.js` | Against one post for everything: light hits and armour, splashes and Big Guys or Rubber suits |
| `crash` of the cart and the Football player, `bang` | `data/zombies.js` | What walls are for |
| `SLIP_TIME`, `SLIP_HIT` | `constants.js` | What a Soapy Floor is worth against a pack of running ones |
| `dodges` (Runner, Little one) | `data/zombies.js` | Gives the Desk Wall its job and lets single zombies through |
| `patience` of the School Bus and the Circus | `data/zombies.js` | How long a boss that stands in the yard can keep a day open |
| `castTime`, `castHit`, `castEvery` of a boss | `data/zombies.js` | The warning is their product, never under 1.2 s (`sim-check.js`) |
| `RAIN_CHALK`, puddles | `constants.js`, `data/days.js` | Rainy days ask for something else than chalk |
| `SLING_BASE`, `SLING_DAMAGE` | `constants.js` | Day 14; the base is the same for all, so a player without hero upgrades is not stuck |
| `DIFFICULTY` | `constants.js` | `hp` and `count` multiply; `slamParts` on Easy: danger, not defeat |

## How to tune a day

1. `node school-defence/tools/day-bot.js --edge --at 0.8,0.9,1,1.1,1.2 --days N --difficulty medium --policy human --seeds 12`: won and stars at so many times the health. Take the factor where the stars are about 2.1 and multiply the day's `tough` by it. Then *human* on Easy (`pack`: danger in about half of the games, still won; `easy` only below 1) and *good* on Hard (`hard`: about 75 %).
2. When the stars are right and the day is dull, change the shape of the waves (which lanes, which kinds), not the health.
3. `--log --days N --difficulty medium --policy human --seed 2` prints the day step by step: where it breaks, and whether there was something to decide.
4. To try a constant without editing it: `SD_SET=SLAM_PARTS=60 node …/day-bot.js …`.
5. `--ways --few --days 26-30`, `--check`, then the tables here with seeds the day was not tuned on (`--from 101`).
