# School Defence: the balance

Part of [SPEC.md](../SPEC.md). What the numbers should give, what they give now, and which number does what. Measured with `node school-defence/tools/day-bot.js`; `--check` compares it with the goals (part of `tools/run-order.sh`), `--margin` shows how far each day is from its edge, `--edge` how wide the middle ground is, `--ways` whether one way wins everything.

## The players of the bot

`tools/bot-players.js`. They use only the public functions of `sim/`. A day starts with the upgrades that the stars earned so far would have bought; `--campaign` plays day after day with the stars really earned.

- **nothing**: builds nothing, throws nothing.
- **simple**: Chalk Throwers lane by lane, a stone every 1.6 s at the zombie nearest the school. No levels, walls, repairs, teachers, early waves.
- **good**: looks at the zombies in each lane, mixes posts, builds walls, levels, takes masteries, repairs, uses teachers on packs, interrupts with stones, calls the next wave when it is calm. One action in 0.7 s; it never blinks, a good human player is somewhat below it.
- **human**: a child of ten who likes the game. Plays like *good*, but looks at the yard once in 1.2 s, reacts 0.6 s late, acts half as often, throws at the wrong zombie one time in four, forgets every second repair, picks masteries, teachers and one post of the six at random, and is a third better or worse from day to day. **The days are tuned for this one.**

Restrictions follow after a plus: `good+only:chalk`, `human+no:teachers`, `human+no:stones`, `human+no:desk`, `human+with:band`.

## Goals

| Player | Easy | Medium | Hard |
|---|---|---|---|
| nothing | loses every day from day 2 (day 1 costs stars) | loses | loses |
| simple | wins days 1–9 | wins the first days | loses most of the time from day 5 |
| human | wins ≥ 95 %, 2–3 stars | wins 65–90 % at the first try, about 2 stars, always within three tries | is not made for it |
| good | wins all | wins all, 3 stars | wins 60–90 %, 1–2 stars |

**The yard is alive.** The mean place where zombies are knocked out is x 3.5–6.5 on Medium for *human* (0 is the school, 9 the gate), somebody is in the yard more than 80 % of the time, never more than 45 zombies at once. **No single way wins:** no post alone, not without teachers, not without stones.

A day lasts 3–6 minutes at × 1 in weeks 1–2, 6–9 later. Each day has a relief after a boss (6, 11, 16, 21, 26). Parts are always short on ordinary days.

## The table (10 seeds)

Won · mean stars · lives lost. The last four columns are of *human* on Medium.

| Day | human: Easy | Medium | Hard | good: Medium | Hard | simple: Easy | Medium | Minutes | x of the knock-outs | Somebody in the yard | Most zombies |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ | 100 % · 3.0★ | 1.9 | 6.7 | 91 % | 6 |
| 2 | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 60 % · 1.7★ | 100 % · 3.0★ | 100 % · 2.9★ · −0.1 | 100 % · 3.0★ | 100 % · 3.0★ | 2.4 | 5.8 | 96 % | 15 |
| 3 | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 90 % · 1.6★ | 100 % · 3.0★ | 100 % · 2.5★ · −0.7 | 100 % · 3.0★ | 100 % · 3.0★ | 3.2 | 5.7 | 96 % | 23 |
| 4 | 100 % · 3.0★ | 100 % · 2.7★ · −0.5 | 0 % · 0.0★ | 100 % · 3.0★ | 70 % · 0.9★ · −3.6 | 100 % · 3.0★ | 100 % · 2.0★ | 4.0 | 5.1 | 98 % | 31 |
| 5 | 100 % · 3.0★ | 100 % · 2.5★ · −0.5 | 20 % · 0.2★ | 100 % · 3.0★ | 90 % · 1.4★ · −2.3 | 100 % · 3.0★ | 90 % · 1.7★ | 4.0 | 5.4 | 97 % | 31 |
| 6 | 100 % · 3.0★ | 80 % · 1.6★ · −3.4 | 0 % · 0.0★ | 100 % · 3.0★ | 80 % · 2.1★ · −1.4 | 100 % · 2.6★ | 30 % · 0.3★ | 5.2 | 4.5 | 97 % | 28 |
| 7 | 100 % · 2.9★ | 100 % · 2.7★ · −0.3 | 0 % · 0.0★ | 100 % · 2.5★ | 90 % · 1.9★ · −1.7 | 100 % · 1.7★ | 20 % · 0.2★ | 5.5 | 5.1 | 97 % | 40 |
| 8 | 100 % · 3.0★ | 100 % · 2.4★ · −1.2 | 0 % · 0.0★ | 100 % · 3.0★ | 40 % · 0.7★ · −4.0 | 100 % · 2.1★ | 40 % · 0.4★ | 5.5 | 5.2 | 93 % | 25 |
| 9 | 100 % · 3.0★ | 100 % · 2.0★ · −2.0 | 0 % · 0.0★ | 100 % · 3.0★ | 90 % · 1.9★ · −1.7 | 100 % · 1.3★ | 0 % · 0.0★ | 5.9 | 5.0 | 97 % | 40 |
| 10 | 100 % · 3.0★ | 60 % · 1.6★ · −3.6 | 0 % · 0.0★ | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 100 % · 2.8★ | 0 % · 0.0★ | 6.2 | 5.0 | 97 % | 26 |
| 11 | 100 % · 3.0★ | 100 % · 1.8★ · −2.4 | 0 % · 0.0★ | 100 % · 3.0★ | 100 % · 2.7★ · −0.3 | 0 % · 0.0★ | 0 % · 0.0★ | 5.4 | 4.6 | 98 % | 40 |
| 12 | 100 % · 3.0★ | 80 % · 2.0★ · −2.3 | 0 % · 0.0★ | 100 % · 3.0★ | 100 % · 2.8★ · −0.5 | 0 % · 0.0★ | 0 % · 0.0★ | 7.3 | 4.7 | 98 % | 39 |
| 13 | 100 % · 3.0★ | 90 % · 2.2★ · −2.5 | 0 % · 0.0★ | 100 % · 3.0★ | 50 % · 0.9★ · −4.3 | 0 % · 0.0★ | 0 % · 0.0★ | 7.3 | 4.6 | 99 % | 40 |
| 14 | 100 % · 3.0★ | 100 % · 1.6★ · −3.0 | 10 % · 0.1★ | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 100 % · 1.8★ | 0 % · 0.0★ | 7.0 | 5.6 | 87 % | 36 |
| 15 | 100 % · 2.9★ | 80 % · 2.2★ · −1.8 | 0 % · 0.0★ | 100 % · 3.0★ | 100 % · 2.6★ · −0.4 | 10 % · 0.2★ | 0 % · 0.0★ | 5.9 | 5.1 | 97 % | 40 |
| 16 | 100 % · 3.0★ | 80 % · 2.4★ · −1.6 | 0 % · 0.0★ | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ | 0 % · 0.0★ | 6.5 | 5.0 | 97 % | 40 |
| 17 | 100 % · 3.0★ | 60 % · 1.8★ · −3.2 | 10 % · 0.1★ | 100 % · 3.0★ | 100 % · 2.8★ · −0.2 | 0 % · 0.0★ | 0 % · 0.0★ | 7.1 | 5.2 | 96 % | 40 |
| 18 | 100 % · 3.0★ | 70 % · 2.1★ · −2.4 | 0 % · 0.0★ | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 10 % · 0.1★ | 0 % · 0.0★ | 6.9 | 5.2 | 98 % | 36 |
| 19 | 100 % · 3.0★ | 80 % · 2.3★ · −1.7 | 0 % · 0.0★ | 100 % · 3.0★ | 80 % · 1.6★ · −3.0 | 0 % · 0.0★ | 0 % · 0.0★ | 7.4 | 5.3 | 98 % | 40 |
| 20 | 100 % · 2.9★ | 90 % · 2.6★ · −1.1 | 0 % · 0.0★ | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ | 0 % · 0.0★ | 7.7 | 5.3 | 98 % | 36 |
| 21 | 100 % · 3.0★ | 80 % · 2.2★ · −2.0 | 0 % · 0.0★ | 100 % · 3.0★ | 40 % · 1.0★ · −4.1 | 0 % · 0.0★ | 0 % · 0.0★ | 7.5 | 5.3 | 98 % | 40 |
| 22 | 100 % · 3.0★ | 70 % · 1.9★ · −3.0 | 0 % · 0.0★ | 100 % · 3.0★ | 90 % · 2.6★ · −0.7 | 0 % · 0.0★ | 0 % · 0.0★ | 7.1 | 5.0 | 98 % | 39 |
| 23 | 100 % · 3.0★ | 80 % · 2.4★ · −1.8 | 0 % · 0.0★ | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ | 0 % · 0.0★ | 7.6 | 5.4 | 95 % | 40 |
| 24 | 100 % · 3.0★ | 80 % · 2.4★ · −1.8 | 0 % · 0.0★ | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ | 0 % · 0.0★ | 8.4 | 5.2 | 97 % | 40 |
| 25 | 100 % · 3.0★ | 70 % · 2.1★ · −2.7 | 0 % · 0.0★ | 100 % · 3.0★ | 60 % · 1.8★ · −2.8 | 0 % · 0.0★ | 0 % · 0.0★ | 9.1 | 5.1 | 97 % | 43 |
| 26 | 100 % · 3.0★ | 90 % · 2.6★ · −1.0 | 0 % · 0.0★ | 100 % · 3.0★ | 70 % · 2.1★ · −2.1 | 0 % · 0.0★ | 0 % · 0.0★ | 5.2 | 5.2 | 98 % | 37 |
| 27 | 100 % · 3.0★ | 70 % · 2.1★ · −2.7 | 10 % · 0.3★ | 100 % · 3.0★ | 90 % · 2.6★ · −0.8 | 0 % · 0.0★ | 0 % · 0.0★ | 7.8 | 5.1 | 99 % | 39 |
| 28 | 100 % · 3.0★ | 100 % · 2.9★ · −0.1 | 0 % · 0.0★ | 100 % · 3.0★ | 30 % · 0.3★ · −6.5 | 0 % · 0.0★ | 0 % · 0.0★ | 8.0 | 5.3 | 97 % | 31 |
| 29 | 100 % · 3.0★ | 70 % · 2.1★ · −2.7 | 20 % · 0.6★ | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ | 0 % · 0.0★ | 8.4 | 5.5 | 98 % | 44 |
| 30 | 100 % · 3.0★ | 90 % · 2.7★ · −0.9 | 0 % · 0.0★ | 100 % · 3.0★ | 80 % · 2.4★ · −1.4 | 0 % · 0.0★ | 0 % · 0.0★ | 10.8 | 5.3 | 99 % | 40 |
| **all** | 100 % · 2.99★ | 86 % · 2.30★ | 11 % · 0.25★ | 100 % · 2.98★ | 85 % · 2.25★ | 37 % · 0.92★ | 19 % · 0.45★ | 6.4 | 5.2 | 97 % | |

In a campaign (12 seeds, a lost day is tried again) *human* on Medium wins 89 % at the first try and every day within three; on Easy it loses none.

Known: *human* on Medium is weakest on days 10 and 17 (60 %); *good* on Hard on days 8 and 28 (30–40 %) while it has 100 % on most days of week 3; *human* wins 11 % on Hard, so Hard is for adults. Days 25 and 30 are long (9 and 11 minutes).

## The margin

How many times healthier the zombies may be before the player loses half of the days (6 seeds). 1.00 is the edge, 7.66 the end of the scale. It moves smoothly where the win rate jumps: the number to look at when a day is tuned.

| Day | human: Easy | Medium | Hard | good: Easy | Medium | Hard |
|---|---|---|---|---|---|---|
| 1 | 7.66 | 7.66 | 7.66 | 7.66 | 7.66 | 7.66 |
| 2 | 4.18 | 2.09 | 0.96 | 4.18 | 2.09 | 1.14 |
| 3 | 2.95 | 1.76 | 1.04 | 3.22 | 2.09 | 1.24 |
| 4 | 2.09 | 1.35 | 0.88 | 2.48 | 1.61 | 1.04 |
| 5 | 2.09 | 1.35 | 0.96 | 2.28 | 1.61 | 1.04 |
| 6 | 2.09 | 1.14 | 0.74 | 3.22 | 1.76 | 1.04 |
| 7 | 1.92 | 1.35 | 0.96 | 2.28 | 1.61 | 1.04 |
| 8 | 2.48 | 1.35 | 0.81 | 2.95 | 1.76 | 1.04 |
| 9 | 2.09 | 1.14 | 0.74 | 3.51 | 1.92 | 1.14 |
| 10 | 1.61 | 1.24 | 0.68 | 2.71 | 1.92 | 1.24 |
| 11 | 1.92 | 1.24 | 0.81 | 3.51 | 1.92 | 1.35 |
| 12 | 1.61 | 1.04 | 0.68 | 2.71 | 1.61 | 1.04 |
| 13 | 1.76 | 1.04 | 0.68 | 2.71 | 1.61 | 1.04 |
| 14 | 3.22 | 1.76 | 0.88 | 7.66 | 4.56 | 1.76 |
| 15 | 1.61 | 1.04 | 0.81 | 2.48 | 1.76 | 1.24 |
| 16 | 1.92 | 1.24 | 0.68 | 3.22 | 1.92 | 1.24 |
| 17 | 1.76 | 1.24 | 0.81 | 2.71 | 1.61 | 1.14 |
| 18 | 1.76 | 1.14 | 0.68 | 3.83 | 2.48 | 1.48 |
| 19 | 1.92 | 1.14 | 0.74 | 2.71 | 1.61 | 1.04 |
| 20 | 1.76 | 1.24 | 0.88 | 2.28 | 1.61 | 1.14 |
| 21 | 1.76 | 1.14 | 0.74 | 2.48 | 1.48 | 0.96 |
| 22 | 1.61 | 1.04 | 0.62 | 2.71 | 1.76 | 1.04 |
| 23 | 1.92 | 1.24 | 0.88 | 2.95 | 1.92 | 1.24 |
| 24 | 2.09 | 1.35 | 0.81 | 2.71 | 1.76 | 1.14 |
| 25 | 1.76 | 1.04 | 0.68 | 2.48 | 1.61 | 1.04 |
| 26 | 1.92 | 1.24 | 0.81 | 2.95 | 1.76 | 1.04 |
| 27 | 2.09 | 1.24 | 0.88 | 2.71 | 1.48 | 1.04 |
| 28 | 2.48 | 1.35 | 0.74 | 4.18 | 1.92 | 1.04 |
| 29 | 2.09 | 1.35 | 0.96 | 2.71 | 1.61 | 1.24 |
| 30 | 1.61 | 1.14 | 0.74 | 2.09 | 1.48 | 1.04 |

## One way to win everything

Won by *human* on Medium when it is allowed only one post (`only:`), everything but one thing (`no:`), or likes one post most of all (`with:`); 5 seeds, so ± 20 %.

| | 18 | 20 | 22 | 24 | 26 | 27 | 28 | 29 | 30 |
|---|---|---|---|---|---|---|---|---|---|
| (free) | 60 % | 100 % | 60 % | 80 % | 100 % | 80 % | 100 % | 80 % | 100 % |
| no:teachers | 60 % | 0 % | 0 % | 20 % | 40 % | 80 % | 100 % | 80 % | 40 % |
| no:stones | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % |
| only:chalk | 40 % | 80 % | 40 % | 20 % | 60 % | 0 % | 100 % | 0 % | 0 % |
| only:desk | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % |
| only:balloon | 60 % | 0 % | 40 % | 40 % | 80 % | 40 % | 60 % | 0 % | 0 % |
| only:soap | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % |
| only:tennis | 100 % | 60 % | 20 % | 40 % | 60 % | 20 % | 100 % | 0 % | 0 % |
| only:books | 100 % | 80 % | 40 % | 20 % | 40 % | 80 % | 100 % | 60 % | 0 % |
| only:static | 20 % | 40 % | 0 % | 40 % | 20 % | 100 % | 40 % | 80 % | 0 % |
| only:band | 20 % | 0 % | 0 % | 60 % | 0 % | 20 % | 40 % | 0 % | 0 % |
| only:drone | — | — | 100 % | 20 % | 40 % | 0 % | 80 % | 20 % | 0 % |
| only:foam | — | — | — | 40 % | 100 % | 40 % | 100 % | 60 % | 0 % |
| no:chalk | 60 % | 100 % | 60 % | 80 % | 80 % | 80 % | 100 % | 80 % | 100 % |
| no:desk | 40 % | 40 % | 80 % | 40 % | 80 % | 60 % | 100 % | 60 % | 0 % |
| no:balloon | 60 % | 100 % | 40 % | 80 % | 80 % | 80 % | 100 % | 80 % | 80 % |
| no:soap | 60 % | 100 % | 60 % | 80 % | 100 % | 80 % | 100 % | 80 % | 100 % |
| no:tennis | 60 % | 80 % | 60 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| no:books | 60 % | 100 % | 40 % | 80 % | 80 % | 80 % | 100 % | 80 % | 100 % |
| no:static | 100 % | 100 % | 60 % | 60 % | 100 % | 60 % | 100 % | 80 % | 100 % |
| no:band | 60 % | 100 % | 60 % | 80 % | 100 % | 80 % | 100 % | 80 % | 100 % |
| no:drone | — | — | 60 % | 80 % | 100 % | 80 % | 100 % | 80 % | 100 % |
| no:foam | — | — | — | 80 % | 100 % | 80 % | 100 % | 80 % | 100 % |
| with:chalk | 100 % | 80 % | 40 % | 40 % | 100 % | 0 % | 100 % | 0 % | 0 % |
| with:desk | 100 % | 100 % | 80 % | 80 % | 100 % | 80 % | 100 % | 80 % | 100 % |
| with:balloon | 100 % | 80 % | 80 % | 100 % | 100 % | 40 % | 80 % | 80 % | 0 % |
| with:soap | 60 % | 100 % | 40 % | 80 % | 80 % | 80 % | 100 % | 60 % | 80 % |
| with:tennis | 100 % | 100 % | 60 % | 40 % | 100 % | 20 % | 100 % | 60 % | 20 % |
| with:books | 100 % | 100 % | 100 % | 60 % | 80 % | 100 % | 100 % | 100 % | 80 % |
| with:static | 40 % | 100 % | 40 % | 80 % | 60 % | 100 % | 100 % | 100 % | 0 % |
| with:band | 100 % | 100 % | 60 % | 100 % | 80 % | 100 % | 100 % | 100 % | 60 % |
| with:drone | — | — | 100 % | 40 % | 100 % | 60 % | 80 % | 80 % | 60 % |
| with:foam | — | — | — | 100 % | 100 % | 40 % | 100 % | 80 % | 60 % |

Read it like this: without stones every late day is lost, without teachers most of them; a single post wins the days made for it (books and the generator on day 27, foam on 26, the drone on 22) and none wins day 30. `with:` shows that every post is worth its parts somewhere: the School Band pushes a losing day back, foam helps on days 24 and 26, the drone on 22 and 26, books on 22, 27 and 29, the generator in the rain (27, 29). The Desk Wall and the Soapy Floor win nothing alone; without walls day 30 is lost and most late days are harder.

## Why a day used to be all or nothing, and what helped

Waves come by the clock. A player a little below the firepower a wave needs is left with some zombies, the next wave adds to them, they break posts, the firepower falls: a loss within a minute, or no loss at all. Two or three Chalk Throwers that reached the gate made it worse: they hit everybody at x 9, the yard stayed empty (day 1: somebody was in it 23 % of the time) and all the posts fell silent together when the line broke.

| Lever | Where | What it does |
|---|---|---|
| `range` of the shooters, nobody hit beyond `COLS` | `data/posts.js` | The biggest one. Zombies walk through half of the yard (x of the knock-outs on days 1–14: *human* 6.7 → 5.3, *good* 7.8 → 6.4), walls and stones get their work, where to build is a choice, days are won with lives lost |
| `CROWD`, `CROWD_CLOCK` | `constants.js` | The break's clock is slow while more than 10 zombies are left: the waves do not pile up |
| `CROWD_MAX` | `constants.js` | A full yard keeps the next ones outside; an empty one calls them (`stepWaves`) |
| `FALL_SHARE` | `constants.js` | A fallen post gives back half of its price: something to build again with |
| `SLAM_HIT`, `SLAM_PARTS`, `SLAM_PUSH`, `SLAM_BARRICADE` | `constants.js` | A lost life buys time, parts and weaker zombies: lives go one by one |
| health of the shooters and walls | `data/posts.js` | How long a line holds after the first zombie reached it |

## What each knob does

| Knob | Where | What it moves |
|---|---|---|
| `tough` of a day | `data/days.js` | The knob for one day: health of everybody, the boss too. 1 % of it is 1 % of the margin of every player |
| `strong` of a day | `data/days.js` | Fewer zombies, each with more health and parts (not the bosses): how full the yard looks, nearly the same difficulty. More of it favours books and chalk, less of it splashes |
| `n` and `gap` of a wave | `data/days.js` | The shape of a day; 10 % more zombies are about 10 % of the margin, and more parts |
| groups of one or two lanes | `data/days.js` | A push in one lane is much harder than the same zombies spread over all (`'any'`); it is what costs single lives |
| `parts` of a day | `data/days.js` | The first two waves; its weight grows as everything is reinvested |
| `drops`, `waveBonus`, `breakTime`, `boxes` | `data/days.js` | The special days (7, 14, 26, 28) |
| `parts` of a zombie | `data/zombies.js` | The snowball: a small change here is a big one in the last waves |
| `LIGHT_VS_ARMOUR`, `takes`, `SPLASH_EDGE` | `constants.js`, `data/zombies.js` | Against one post for everything: light hits and armour, splashes and Big Guys or Rubber suits |
| `crash` of the cart and the Football player, `bang` | `data/zombies.js` | What walls are for. Runners bang hard (30) because only a wall stops them |
| `dodges` (Runner, Little one) | `data/zombies.js` | Gives the Desk Wall its job and lets single zombies through |
| `castTime`, `castHit`, `castEvery` of a boss | `data/zombies.js` | The warning is their product, never under 1.2 s (`sim-check.js`) |
| `RAIN_CHALK`, puddles | `constants.js`, `data/days.js` | Rainy days ask for something else than chalk |
| `SLING_BASE`, `SLING_DAMAGE` | `constants.js` | Day 14; the base is the same for all, so a player without hero upgrades is not stuck |
| `DIFFICULTY` | `constants.js` | `hp` and `count` multiply. *human* has about 1.2 of margin on Medium, 1.9 on Easy, 0.8 on Hard; *good* 1.1 on Hard |

## How to tune a day

1. `node school-defence/tools/day-bot.js --edge --at 0.7,0.8,0.9,1,1.1,1.2 --days N --difficulty medium --policy human --seeds 12`: won and stars at so many times the health. Take the factor where the win rate is 80–90 % and multiply the day's `tough` by it. Then the same for `good` on Hard.
2. When only one of the two fits, change the shape of the waves (which lanes, which kinds), not the health.
3. `--log --days N --difficulty hard --policy good --seed 2` prints the day step by step: where it breaks.
4. To try a constant without editing it: `SD_SET=SLAM_PARTS=60 node …/day-bot.js …`.
5. `--ways --few --days 26-30`, `--check`, then the tables here.
