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
| human | wins ≥ 97 %, 2.3–3.0 stars, a moment of danger in at least 40 % of the games of days 3–30, on every day fewer lives lost than on Medium | wins 70–95 % of each day from day 4 on at the first try (about 85 % of the campaign), 1.8–2.6 stars, always within three tries | is not made for it |
| good | wins all | wins all | wins 55–95 % |

- **A moment of danger**: a zombie within 1.5 cells of the school or a barricade below half.
- **Easy is easier in every number a player can see** (`sim-check.js`, all 30 days): no zombie and no boss has more health than on Medium, no wave has more of them, there are never fewer parts, more lives. Until session 5d the days had an `easy` factor of up to 1.5 on the health, to get a moment of danger into 80 % of the games. A family goes to Easy because of a boss, and met a tougher one: day 25 had a Circus of 11,183 instead of 7,455. That promise is worth more than the danger, so its goal is 40 % now, and the danger may come only from how the waves come: `pack`, the lanes, less help from the slammed door.
- **The same zombie is as strong as yesterday, or nearly**: the health of a Walker changes by at most about 25 % from one day to the next, after a boss it may fall by 30 % (`sim-check.js`, all three levels; it was 64 on day 10 after 140 on day 9, and 234 on day 15 after 148). How hard a day is comes from how many and in which shape.
- **The end of a day**: few Big Guys in the last wave, they only get pushed around with stones.
- **The length** (*human*, Medium, × 1): days 1–2 1.5–3 minutes, usual days 3–5.5, a boss day up to 6.5, day 30 up to 8, all of them 160 at most; the last wave ends at most 90 s after its last zombie came in.
- **The yard is alive**: the first zombie walks in at once, never more than 4 s without one on day 1; at most about 30 at once on days 1–14, 40 later; the mean place where zombies are knocked out is x 3–6.5 (0 is the school, 9 the gate).
- **No single way wins**: no post alone wins a day of weeks 3–5 more than half of the time, nor does playing without teachers, or without stones. Every post is built when a player picks by what comes; both masteries of a post are worth taking.
- A week gets harder slowly, with a relief after the boss (6, 11, 16, 21, 26).

**What `--check` allows.** It plays 1–5 games of a day (`CHECK_SEEDS`), so the goals of a month are compared as they stand above and a single day is looser:

| Goal | `--check` |
|---|---|
| *human*, Easy: ≥ 97 % won, stars ≥ 2.3, danger ≥ 40 % | the same over all days, but danger ≥ 35 % (84 games give ± 5 %; its own seeds show 39 %); a single day ≥ 66 % won (one game of three may be lost) |
| *human*, Easy loses fewer lives than on Medium | the same over all days; a single day up to 2.5 more |
| *human*, Medium: 70–95 % won | 65–96 % over days 5–30; a single day ≥ 33 % |
| *human*, Medium: 1.8–2.6 stars | 1.8–2.7 over days 5–30 |
| *good* wins all on Medium, 55–95 % on Hard | all, with 2 stars at least; on Hard over days 5–30 |
| *simple*, Easy: ≥ 80 % of days 1–12 | one game of two |
| *child*, Easy: ≥ 80 % of days 1–10 | the same over the ten days; a single day ≥ 60 % (5 games) |
| the length: 5.5, 6.5 with a boss, 8 on day 30 | 7, 7.8 (also day 28), 8.8; days 5–30 together 160 minutes |
| the last wave: 90 s | not checked: the table below |
| health, numbers and parts on Easy | not here: `sim-check.js`, exact, all 30 days |

## The table (session 5f; 10 seeds that the days were not tuned on: 5001–5010)

Won · mean stars · lives lost. Danger is the share of the games with a moment of it; the last columns are of *human* on Medium. The column of *child* is from a campaign of 24 games, the first try. Ten games give ± 10–15 % for one day.

| Day | human: Easy | danger | Medium | danger | Hard | good: Medium | Hard | child: Easy | simple: Easy | Medium | Minutes | After the last zombie, s | Most zombies | x of the knock-outs |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 100 % · 3.0★ · −0.0 | 0 % | 100 % · 2.9★ · −0.1 | 30 % | 100 % | 100 % · 2.9★ | 100 % · 1.7★ · −2.3 | 100 % · 3.0★ | 100 % · 3.0★ | 100 % | 2.1 | 50 | 19 | 5.0 |
| 2 | 100 % · 2.9★ · −0.1 | 10 % | 100 % · 2.9★ · −0.1 | 20 % | 100 % | 100 % · 3.0★ | 100 % · 2.9★ · −0.1 | 100 % · 2.3★ | 100 % · 2.5★ | 100 % | 2.3 | 35 | 24 | 5.2 |
| 3 | 100 % · 2.4★ · −1.1 | 60 % | 100 % · 1.9★ · −1.9 | 100 % | 50 % | 100 % · 2.4★ | 100 % · 1.9★ · −2.1 | 100 % · 2.0★ | 100 % · 2.0★ | 100 % | 2.9 | 27 | 28 | 4.6 |
| 4 | 100 % · 3.0★ · −0.0 | 30 % | 90 % · 1.7★ · −2.3 | 100 % | 40 % | 100 % · 3.0★ | 100 % · 2.7★ · −0.5 | 100 % · 2.0★ | 100 % · 2.0★ | 100 % | 3.3 | 34 | 28 | 4.9 |
| 5 | 100 % · 3.0★ · −0.0 | 10 % | 90 % · 1.7★ · −2.7 | 100 % | 50 % | 100 % · 3.0★ | 100 % · 2.9★ · −0.2 | 92 % · 1.8★ | 100 % · 2.0★ | 100 % | 3.8 | 52 | 28 | 4.5 |
| 6 | 100 % · 2.0★ · −2.2 | 100 % | 100 % · 2.1★ · −1.9 | 100 % | 0 % | 100 % · 3.0★ | 100 % · 1.5★ · −2.5 | 100 % · 2.0★ | 100 % · 2.0★ | 100 % | 3.3 | 71 | 24 | 4.5 |
| 7 | 100 % · 2.5★ · −0.5 | 50 % | 100 % · 2.1★ · −1.8 | 100 % | 70 % | 100 % · 2.2★ | 100 % · 2.7★ · −0.4 | 92 % · 1.2★ | 100 % · 1.5★ | 0 % | 5.3 | 30 | 28 | 5.0 |
| 8 | 100 % · 2.2★ · −1.5 | 80 % | 100 % · 1.8★ · −2.6 | 100 % | 50 % | 100 % · 2.7★ | 100 % · 1.6★ · −2.2 | 100 % · 1.2★ | 100 % · 1.1★ | 0 % | 4.3 | 67 | 28 | 5.0 |
| 9 | 100 % · 2.0★ · −2.1 | 100 % | 100 % · 1.7★ · −2.5 | 90 % | 0 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 96 % · 1.0★ | 100 % · 1.1★ | 0 % | 4.8 | 32 | 28 | 5.0 |
| 10 | 100 % · 3.0★ · −0.0 | 0 % | 100 % · 2.1★ · −1.9 | 80 % | 30 % | 100 % · 3.0★ | 70 % · 1.8★ · −2.1 | 75 % · 1.2★ | 100 % · 2.0★ | 30 % | 4.4 | 77 | 32 | 5.3 |
| 11 | 100 % · 3.0★ · −0.0 | 50 % | 100 % · 2.4★ · −1.1 | 90 % | 40 % | 100 % · 3.0★ | 100 % · 2.2★ · −0.9 | — | 80 % · 0.8★ | 0 % | 4.5 | 13 | 28 | 5.7 |
| 12 | 100 % · 3.0★ · −0.0 | 0 % | 100 % · 2.9★ · −0.1 | 60 % | 30 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | — | 100 % · 1.0★ | 0 % | 4.9 | 34 | 28 | 5.6 |
| 13 | 100 % · 2.8★ · −0.2 | 40 % | 100 % · 1.8★ · −2.9 | 80 % | 20 % | 100 % · 3.0★ | 90 % · 1.8★ · −2.8 | — | 80 % · 0.8★ | 0 % | 4.4 | 54 | 28 | 5.3 |
| 14 | 100 % · 2.8★ · −0.3 | 70 % | 100 % · 2.4★ · −1.1 | 100 % | 40 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | — | 100 % · 1.3★ | 10 % | 5.3 | 57 | 28 | 5.0 |
| 15 | 100 % · 2.8★ · −0.9 | 60 % | 90 % · 2.3★ · −1.6 | 80 % | 30 % | 100 % · 3.0★ | 90 % · 2.7★ · −0.6 | — | 0 % · 0.0★ | 0 % | 4.9 | 67 | 38 | 5.1 |
| 16 | 100 % · 2.5★ · −1.1 | 80 % | 100 % · 2.6★ · −1.1 | 50 % | 10 % | 100 % · 3.0★ | 80 % · 1.4★ · −3.3 | — | 20 % · 0.2★ | 0 % | 4.1 | 47 | 38 | 5.2 |
| 17 | 100 % · 2.8★ · −0.9 | 30 % | 100 % · 2.4★ · −1.9 | 30 % | 10 % | 100 % · 3.0★ | 40 % · 1.2★ · −3.6 | — | 0 % · 0.0★ | 0 % | 5.3 | 55 | 38 | 5.4 |
| 18 | 100 % · 2.6★ · −0.9 | 50 % | 80 % · 1.7★ · −3.0 | 70 % | 30 % | 100 % · 3.0★ | 80 % · 2.2★ · −1.5 | — | 0 % · 0.0★ | 0 % | 5.3 | 48 | 38 | 4.7 |
| 19 | 100 % · 2.8★ · −0.7 | 40 % | 90 % · 2.2★ · −1.8 | 70 % | 0 % | 100 % · 3.0★ | 90 % · 1.9★ · −2.1 | — | 60 % · 0.6★ | 0 % | 5.0 | 61 | 38 | 5.0 |
| 20 | 90 % · 2.7★ · −1.2 | 40 % | 80 % · 2.3★ · −2.1 | 40 % | 50 % | 100 % · 3.0★ | 100 % · 2.6★ · −0.7 | — | 0 % · 0.0★ | 0 % | 5.2 | 80 | 38 | 5.2 |
| 21 | 100 % · 3.0★ · −0.0 | 40 % | 80 % · 2.2★ · −2.1 | 60 % | 50 % | 100 % · 3.0★ | 80 % · 2.2★ · −1.6 | — | 0 % · 0.0★ | 0 % | 5.3 | 47 | 38 | 5.2 |
| 22 | 100 % · 2.3★ · −1.9 | 80 % | 90 % · 1.5★ · −4.5 | 90 % | 0 % | 100 % · 3.0★ | 100 % · 2.6★ · −0.8 | — | 70 % · 0.7★ | 0 % | 5.1 | 69 | 38 | 5.2 |
| 23 | 100 % · 2.8★ · −0.8 | 60 % | 90 % · 1.7★ · −4.5 | 100 % | 0 % | 100 % · 3.0★ | 90 % · 2.2★ · −2.2 | — | 50 % · 0.5★ | 0 % | 5.3 | 50 | 38 | 5.0 |
| 24 | 100 % · 2.9★ · −0.2 | 40 % | 100 % · 2.7★ · −0.7 | 60 % | 10 % | 100 % · 3.0★ | 80 % · 2.4★ · −1.4 | — | 0 % · 0.0★ | 0 % | 5.3 | 50 | 38 | 5.5 |
| 25 | 90 % · 2.4★ · −2.0 | 70 % | 60 % · 1.7★ · −4.0 | 60 % | 0 % | 100 % · 3.0★ | 70 % · 1.5★ · −3.3 | — | 0 % · 0.0★ | 0 % | 6.1 | 56 | 41 | 5.1 |
| 26 | 100 % · 3.0★ · −0.0 | 30 % | 90 % · 1.7★ · −3.0 | 80 % | 40 % | 100 % · 3.0★ | 80 % · 1.6★ · −3.1 | — | 0 % · 0.0★ | 0 % | 4.6 | 30 | 38 | 5.6 |
| 27 | 100 % · 2.4★ · −1.1 | 70 % | 90 % · 2.3★ · −2.3 | 80 % | 30 % | 100 % · 3.0★ | 80 % · 2.3★ · −1.5 | — | 60 % · 0.6★ | 0 % | 5.5 | 70 | 38 | 5.2 |
| 28 | 100 % · 2.8★ · −0.3 | 60 % | 90 % · 2.2★ · −2.2 | 80 % | 60 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | — | 50 % · 0.5★ | 0 % | 5.3 | 77 | 38 | 4.9 |
| 29 | 100 % · 3.0★ · −0.0 | 20 % | 80 % · 2.4★ · −1.8 | 20 % | 0 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | — | 0 % · 0.0★ | 0 % | 5.3 | 64 | 43 | 5.4 |
| 30 | 100 % · 3.0★ · −0.0 | 30 % | 90 % · 2.6★ · −1.1 | 70 % | 20 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | — | 0 % · 0.0★ | 0 % | 6.7 | 23 | 38 | 5.4 |
| **all** | 99 % · 2.71★ | 50 % (from day 3) | 93 % · 2.16★ | 73 % | 32 % | 100 % · 2.94★ | 91 % · 2.28★ | 96 % | 56 % | 21 % | **140 in all** | 51 | | 5.1 |

In a campaign (the same 10 seeds, a lost day is tried again) *human* on Medium wins 93 % at the first try and every day within three (day 17 at 70 %, days 16, 20, 21 and 22 at 80 %, the others 90–100 %); on Easy 299 days of 300 at the first try. *child* on Easy (24 seeds) wins 96 % of days 1–10 at the first try and every one within three.

**What session 5f changed.** Medium was safe on 17 of the 27 days from day 4 on (ten games of ten won, 2.44★, danger in 52 % of the games). The waves of days 4–30 have a slope now: the first ones have 11–33 % fewer zombies (not on day 5), so less is earned early; the last ones about as many as before (84–110 %), more on days 11, 12 and 14 and twice as many on day 26; days 12, 24 and 26 start with 20–55 parts less. On Medium the zombies of an `'any'` group walk in packs of 2–7 (not on day 20), and the breaks are shorter; the last waves of days 20 and 28 come in slower. Only two days changed the health for all levels: day 22 (`tough` 1.62 → 1.47) and day 30 (2.18 → 2.07) are softer. Now 12 of the 27 days are won ten times of ten, 2.16★, danger in 73 %, and the month is 8 minutes shorter.

**Known, and where the goals are not met:**

- **Medium, 70–95 % at the first try**: 14 of the 27 days from day 4 on are in it. Twelve are still won ten times of ten (6–14, 16, 17, 24), most of them with lives lost and a moment of danger. Day 25 (the Circus) was won 6 times of 10 here and 9 of 10 on two other sets of seeds. Over the campaign it is 93 %, not 85 %.
- **Medium, stars 1.8–2.6**: 17 of 27 days. Over it are 12 (2.9) and 24 (2.7); a little under it are 4, 5, 9, 18, 23, 25 and 26 (1.7) and day 22 (1.5).
- **The saver** (*human+saves:a*) does not win every Medium day within five tries, and never did: in a campaign with `--tries 5` it wins 10 % of the days at the first try, before session 5f as well as after it, and only days 1, 14 and sometimes 2, 3, 6, 7 and 13 at all. With the upgrades of the usual stars it wins 23 % of the games (22 % before; day 12 went down, day 8 is won ten times of ten). The shapes of the waves did not change that. Tried and not built: 60 % more starting parts and 30 % more drops gave it 67 % of the games.
- **Easy**: *human* lost one game of ten on days 20 and 25; on day 6 it loses a little more lives than on Medium (2.2 against 1.9), on every other day fewer or as many.
- ***child***: day 10 is won 75 % at the first try here and 88 % in 40 more campaigns (83 % together); every day within three tries.
- **The length on Medium**: all usual days last at most 5.5 minutes, the Circus 6.1, day 30 6.7; no last wave needs more than 80 s after its last zombie (day 28 had 105 s on one other set of seeds).
- Day 29 can have 41–46 zombies in the yard: the bosses and what they let out do not wait at the gate.
- *human* wins about a third of the days on Hard: Hard is for adults. *good* on Hard wins day 17 only 4 times of 10 here (7 and 9 of 10 on two other sets).

## One way to win everything

**Old: measured before session 5f, not again since.** The waves of days 4–30 are others now: take the order of the posts from it, not the numbers.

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

**Old: measured in session 3c, before the changes of 5d and 5f.**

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

**Old: read from the logs before session 5f;** the numbers of zombies and of starting parts are a little lower now.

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
| `pack` of a level or a day | `constants.js`, `data/days.js` | So many zombies of an `'any'` group walk one behind the other in one lane. The same number, health and parts, but a lane is pressed while the others are quiet (inside a pack they follow each other in `PACK_GAP` 0.4 of the group's gap): danger and single lives. The only lever for Easy that no player can call unfair; also the first one to try when Medium is too safe (2–7 on nearly every day from day 4 on). |
| the slope of a day: `n` of the first waves against the last ones | `data/days.js` | What makes a safe day a real try without more health: fewer zombies at first are fewer parts at first, and the last waves meet fewer posts. Fewer zombies in all also make the day shorter |
| `parts` of a day | `data/days.js` | The first two waves; its weight grows as everything is reinvested |
| `drops`, `waveBonus`, `breakTime`, `boxes`, `supplies` | `data/days.js` | The special days (7, 14, 26, 28); `breakTime` 4–10 from day 5 on (12 without it): shorter days, a little harder |
| `parts` of a zombie | `data/zombies.js` | The snowball: a small change here is a big one in the last waves |
| `LIGHT_VS_ARMOUR`, `takes`, `SPLASH_EDGE` | `constants.js`, `data/zombies.js` | Against one post for everything: light hits and armour, splashes and Big Guys or Rubber suits |
| `crash` of the cart and the Football player, `bang` | `data/zombies.js` | What walls are for |
| `SLIP_TIME`, `SLIP_HIT` | `constants.js` | What a Soapy Floor is worth against a pack of running ones |
| `dodges` (Runner, Little one) | `data/zombies.js` | Gives the Desk Wall its job and lets single zombies through |
| `patience` of the School Bus and the Circus | `data/zombies.js` | How long a boss that stands in the yard can keep a day open |
| `castTime`, `castHit`, `castEvery` of a boss | `data/zombies.js` | The warning is their product, never under 1.2 s (`sim-check.js`) |
| `RAIN_CHALK`, puddles | `constants.js`, `data/days.js` | Rainy days ask for something else than chalk |
| `SLING_BASE`, `SLING_DAMAGE` | `constants.js` | Day 14; the base is the same for all, so a player without hero upgrades is not stuck |
| `DIFFICULTY` | `constants.js` | `hp` and `count` multiply; `slamParts` on Easy: danger, not defeat. It is 2 since session 5f (3 before: a lost life was the best income of a day). *human* wins 100 % with 3 and with 2; *child* wins 97 % of days 1–10 with 3, 94 % with 2, 90 % with 1.5, 87 % with 1 |

## How to tune a day

1. `node school-defence/tools/day-bot.js --edge --at 0.8,0.9,1,1.1,1.2 --days N --difficulty medium --policy human --seeds 12`: won and stars at so many times the health. Take the factor where the stars are about 2.1 and multiply the day's `tough` by it. Then *human* on Easy (`pack`: danger in about half of the games, still won; `easy` only below 1) and *good* on Hard (`hard`: about 75 %).
2. When the stars are right and the day is dull, change the shape of the waves (which lanes, which kinds), not the health.
3. `--log --days N --difficulty medium --policy human --seed 2` prints the day step by step: where it breaks, and whether there was something to decide.
4. A player who loses a day again and again: `--campaign --tries 5 --policy human+saves:a`.
5. To try a constant without editing it: `SD_SET=SLAM_PARTS=60 node …/day-bot.js …`.
6. `--ways --few --days 26-30`, `--check`, then the tables here with seeds the day was not tuned on (`--from 101`).
