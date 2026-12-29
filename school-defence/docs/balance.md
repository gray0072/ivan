# School Defence: the balance

Part of [SPEC.md](../SPEC.md). What the numbers should give, what they give now, and which number does what. Measured with `node school-defence/tools/day-bot.js`; `--check` compares it with the goals (part of `tools/run-order.sh`), `--edge` shows how wide the middle ground of a day is, `--margin` how far it is from its edge, `--ways` whether one way wins everything.

## The players of the bot

`tools/bot-players.js`. They use only the public functions of `sim/`. A day starts with the upgrades that the stars earned so far would have bought; `--campaign` plays day after day with the stars really earned.

- **nothing**: builds nothing, throws nothing.
- **simple**: Chalk Throwers lane by lane, a stone every 1.6 s at the zombie nearest the school. No levels, walls, repairs, teachers, early waves. On Easy it stands for a child of eight who only builds and hardly throws.
- **good**: looks at the zombies in each lane, picks the posts that do most for their parts against what comes that day, builds walls before a pack of running ones, levels, takes masteries, repairs, uses teachers on packs, interrupts with stones, calls the next wave when it is calm. One action in 0.7 s; it never blinks, a good human player is somewhat below it.
- **human**: a child of ten who likes the game. Plays like *good*, but looks at the yard once in 1.2 s, reacts 0.6 s late, acts half as often, throws at the wrong zombie one time in four, forgets every second repair, picks masteries, teachers and one post of the six at random, likes the post that is new today, and is a third better or worse from day to day. **The days are tuned for this one.**

Restrictions follow after a plus: `good+only:chalk`, `human+no:teachers`, `human+no:stones`, `human+no:desk`, `human+with:band`, `human+a:band` and `human+b:band` (takes that post to its first or second mastery).

## Goals

| Player | Easy | Medium | Hard |
|---|---|---|---|
| nothing | loses every day from day 2; one star at most on day 1 | the same | the same |
| simple | wins days 1–12 (80 % and more) | wins the first days | loses most of the time from day 5 |
| human | wins ≥ 97 %, 2.5–2.9 stars in the late weeks, and from day 3 every day has a moment of danger | wins 65–95 % of each day at the first try, 2–2.5 stars, always within three tries | is not made for it |
| good | wins all | wins all | wins 55–95 % |

- **A moment of danger**: a zombie within 1.5 cells of the school or a barricade below half.
- **The length** (*human*, Medium, × 1): days 1–2 1.5–3 minutes, usual days 3–5.5, a boss day up to 6.5, day 30 up to 8, all of them 160 at most.
- **The yard is alive**: the first zombie walks in at once, never more than 4 s without one on day 1; at most about 30 at once on days 1–14, 40 later; the mean place where zombies are knocked out is x 3–6.5 (0 is the school, 9 the gate).
- **No single way wins**: no post alone wins a day of weeks 3–5 more than half of the time, nor does playing without teachers, or without stones. Every post is built when a player picks by what comes; both masteries of a post are worth taking.
- A week gets harder slowly, with a relief after the boss (6, 11, 16, 21, 26).

## The table (10 seeds that the days were not tuned on: 401–410)

Won · mean stars · lives lost. The last columns are of *human* on Medium; "danger" is the share of the days with a moment of it.

| Day | human: Easy | danger | Medium | danger | Hard | good: Medium | Hard | simple: Easy | Medium | Minutes | After the last zombie, s | Most zombies | x of the knock-outs |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 100 % · 3.0★ · −0.0 | 0 % | 100 % · 2.9★ · −0.1 | 30 % | 100 % | 100 % · 3.0★ | 100 % · 1.7★ · −2.3 | 100 % · 3.0★ | 100 % | 2.1 | 49 | 18 | 5.1 |
| 2 | 100 % · 3.0★ · −0.0 | 0 % | 100 % · 2.9★ · −0.2 | 10 % | 100 % | 100 % · 2.9★ | 100 % · 2.9★ · −0.1 | 100 % · 2.9★ | 100 % | 2.2 | 33 | 24 | 5.2 |
| 3 | 100 % · 2.3★ · −0.9 | 80 % | 100 % · 1.8★ · −2.1 | 100 % | 30 % | 100 % · 2.7★ | 100 % · 1.5★ · −2.6 | 100 % · 2.0★ | 100 % | 2.8 | 25 | 28 | 4.7 |
| 4 | 100 % · 2.4★ · −0.8 | 90 % | 90 % · 1.9★ · −2.5 | 100 % | 60 % | 100 % · 3.0★ | 90 % · 2.3★ · −1.2 | 100 % · 2.0★ | 100 % | 3.8 | 43 | 28 | 4.8 |
| 5 | 100 % · 2.7★ · −0.6 | 60 % | 100 % · 2.5★ · −0.7 | 70 % | 20 % | 100 % · 3.0★ | 80 % · 2.0★ · −1.5 | 100 % · 1.9★ | 60 % | 3.7 | 47 | 28 | 4.7 |
| 6 | 100 % · 2.6★ · −0.5 | 50 % | 100 % · 2.2★ · −1.8 | 90 % | 30 % | 100 % · 3.0★ | 100 % · 1.2★ · −3.2 | 100 % · 2.0★ | 90 % | 3.7 | 37 | 28 | 5.2 |
| 7 | 100 % · 2.5★ · −0.6 | 70 % | 100 % · 2.6★ · −0.7 | 70 % | 30 % | 100 % · 2.7★ | 80 % · 1.7★ · −2.0 | 90 % · 0.9★ | 0 % | 5.7 | 44 | 28 | 4.9 |
| 8 | 100 % · 2.5★ · −0.7 | 80 % | 100 % · 2.6★ · −1.0 | 90 % | 60 % | 100 % · 3.0★ | 100 % · 1.6★ · −2.2 | 100 % · 1.0★ | 0 % | 5.1 | 61 | 28 | 5.4 |
| 9 | 100 % · 2.6★ · −0.8 | 80 % | 100 % · 2.0★ · −2.0 | 80 % | 0 % | 100 % · 3.0★ | 100 % · 2.4★ · −1.0 | 100 % · 1.0★ | 0 % | 5.3 | 29 | 28 | 5.3 |
| 10 | 100 % · 2.7★ · −0.4 | 60 % | 100 % · 2.6★ · −0.6 | 70 % | 10 % | 100 % · 3.0★ | 90 % · 2.6★ · −0.7 | 100 % · 1.9★ | 90 % | 4.6 | 53 | 32 | 6.0 |
| 11 | 100 % · 2.7★ · −0.3 | 90 % | 100 % · 2.2★ · −1.4 | 100 % | 40 % | 100 % · 3.0★ | 100 % · 1.9★ · −2.0 | 100 % · 1.0★ | 0 % | 4.3 | 21 | 28 | 5.4 |
| 12 | 100 % · 3.0★ · −0.0 | 0 % | 100 % · 2.6★ · −0.8 | 50 % | 10 % | 100 % · 3.0★ | 100 % · 2.6★ · −0.7 | 60 % · 0.6★ | 0 % | 6.0 | 41 | 28 | 5.5 |
| 13 | 100 % · 2.6★ · −1.7 | 40 % | 100 % · 2.5★ · −1.2 | 40 % | 10 % | 100 % · 3.0★ | 50 % · 0.8★ · −4.6 | 10 % · 0.1★ | 0 % | 5.1 | 65 | 28 | 5.7 |
| 14 | 100 % · 2.5★ · −1.3 | 100 % | 100 % · 2.0★ · −2.3 | 100 % | 0 % | 100 % · 3.0★ | 100 % · 2.0★ · −1.0 | 100 % · 1.0★ | 10 % | 6.0 | 94 | 28 | 5.6 |
| 15 | 90 % · 2.6★ · −1.2 | 30 % | 80 % · 2.0★ · −2.5 | 60 % | 0 % | 100 % · 3.0★ | 70 % · 1.9★ · −2.1 | 0 % · 0.0★ | 0 % | 5.5 | 74 | 38 | 5.1 |
| 16 | 100 % · 2.9★ · −0.5 | 10 % | 100 % · 2.6★ · −1.2 | 30 % | 20 % | 100 % · 3.0★ | 80 % · 1.8★ · −2.5 | 0 % · 0.0★ | 0 % | 4.7 | 49 | 38 | 5.3 |
| 17 | 100 % · 2.5★ · −1.3 | 40 % | 100 % · 2.8★ · −0.5 | 10 % | 10 % | 100 % · 3.0★ | 80 % · 2.4★ · −1.2 | 0 % · 0.0★ | 0 % | 5.3 | 41 | 38 | 5.5 |
| 18 | 100 % · 2.6★ · −1.3 | 20 % | 90 % · 2.4★ · −1.7 | 40 % | 20 % | 100 % · 3.0★ | 80 % · 2.4★ · −1.2 | 0 % · 0.0★ | 0 % | 5.9 | 51 | 38 | 5.3 |
| 19 | 100 % · 2.6★ · −0.9 | 50 % | 100 % · 3.0★ · −0.0 | 20 % | 20 % | 100 % · 3.0★ | 60 % · 1.7★ · −2.6 | 0 % · 0.0★ | 0 % | 5.3 | 44 | 38 | 5.7 |
| 20 | 100 % · 3.0★ · −0.0 | 10 % | 80 % · 2.4★ · −1.8 | 30 % | 20 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ | 0 % | 5.9 | 83 | 38 | 5.4 |
| 21 | 100 % · 2.3★ · −2.9 | 50 % | 90 % · 2.5★ · −1.4 | 40 % | 60 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ | 0 % | 5.9 | 51 | 38 | 5.6 |
| 22 | 100 % · 1.9★ · −4.3 | 80 % | 80 % · 2.4★ · −1.8 | 30 % | 0 % | 100 % · 3.0★ | 60 % · 1.5★ · −3.1 | 0 % · 0.0★ | 0 % | 5.4 | 52 | 38 | 5.4 |
| 23 | 100 % · 2.5★ · −1.5 | 60 % | 80 % · 2.1★ · −2.7 | 40 % | 0 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ | 0 % | 5.8 | 43 | 38 | 5.4 |
| 24 | 100 % · 2.1★ · −3.7 | 70 % | 70 % · 1.7★ · −4.1 | 60 % | 0 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ | 0 % | 6.1 | 48 | 38 | 4.9 |
| 25 | 100 % · 2.7★ · −1.4 | 60 % | 100 % · 2.7★ · −0.9 | 20 % | 0 % | 100 % · 3.0★ | 40 % · 1.2★ · −4.2 | 0 % · 0.0★ | 0 % | 6.7 | 65 | 40 | 5.4 |
| 26 | 100 % · 2.2★ · −3.0 | 60 % | 90 % · 2.4★ · −1.7 | 50 % | 10 % | 100 % · 3.0★ | 90 % · 2.7★ · −0.7 | 0 % · 0.0★ | 0 % | 4.4 | 37 | 38 | 5.7 |
| 27 | 100 % · 2.1★ · −3.0 | 80 % | 70 % · 2.0★ · −3.1 | 60 % | 10 % | 100 % · 3.0★ | 100 % · 2.9★ · −0.2 | 0 % · 0.0★ | 0 % | 5.9 | 56 | 38 | 5.4 |
| 28 | 100 % · 2.8★ · −0.5 | 50 % | 100 % · 2.4★ · −1.3 | 70 % | 60 % | 100 % · 3.0★ | 100 % · 2.3★ · −1.6 | 30 % · 0.3★ | 0 % | 6.7 | 123 | 38 | 5.3 |
| 29 | 100 % · 2.8★ · −1.0 | 10 % | 80 % · 2.4★ · −1.8 | 30 % | 20 % | 100 % · 3.0★ | 90 % · 2.7★ · −0.7 | 0 % · 0.0★ | 0 % | 5.5 | 51 | 41 | 5.6 |
| 30 | 100 % · 3.0★ · −0.0 | 0 % | 80 % · 2.4★ · −1.8 | 20 % | 0 % | 100 % · 3.0★ | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ | 0 % | 7.2 | 77 | 38 | 5.4 |
| **all** | 100 % · 2.59★ | 53 % | 93 % · 2.38★ | 56 % | 25 % | 100 % · 2.98★ | 88 % · 2.19★ | 43 % | 22 % | **153 in all** | 53 | | 5.3 |

In a campaign (12 seeds, a lost day is tried again) *human* on Medium wins 95 % at the first try and every day within three, on Easy 100 %; the days won last about 155 minutes in all.

**Known, and where the goals are not met:**

- *human* on Easy has a moment of danger in about half of its games, not in 80 %: in three of four games on days 3–11, less later. More of it there costs days: with the zombies 10 % healthier days 15, 20, 24 and 30 are lost now and then. The stars and the danger pull against each other.
- A few usual days last 6 minutes and more (12, 24, and 28 with its parts for the whole day), the Circus nearly 7. The end of a day is longer than 40 s where a boss or slow zombies come last; then there is something to do (days 14, 28 and 30 are the longest).
- Day 29 can have 41–46 zombies in the yard: the bosses and what they let out do not wait at the gate.
- *simple* on Easy wins 60 % of day 12: Big Guys are not for chalk alone.
- *human* wins about a quarter of the days on Hard, nearly none after day 22: Hard is for adults. *good* on Hard is below 55 % on single days (13, 25) and at 100 % on others: ± 15 % with ten games.

## One way to win everything

Won by *human* on Medium when it is allowed only one post (`only:`), no teachers or no stones; 6 seeds, so ± 20 %.

| | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| (free) | 100 | 100 | 100 | 67 | 100 | 83 | 100 | 67 | 83 | 100 | 100 | 83 | 100 | 100 | 100 | 67 |
| no:teachers | 33 | 83 | 17 | 67 | 50 | 50 | 83 | 50 | 50 | 0 | 67 | 50 | 67 | 100 | 50 | 17 |
| only:chalk | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| only:balloon | 0 | 33 | 50 | 0 | 17 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| only:tennis | 0 | 0 | 0 | 0 | 17 | 0 | 50 | 0 | 0 | 0 | 0 | 0 | 0 | 33 | 0 | 0 |
| only:books | 17 | 33 | 0 | 50 | 67 | 0 | 0 | 33 | 33 | 0 | 0 | 0 | 33 | 50 | 0 | 0 |
| only:static | — | 0 | 0 | 0 | 50 | 0 | 17 | 0 | 17 | 0 | 0 | 0 | 0 | 0 | 17 | 0 |
| only:band | — | — | — | 0 | 50 | 0 | 33 | 0 | 0 | 83 | 0 | 0 | 0 | 33 | 0 | 0 |
| only:drone | — | — | — | — | — | — | — | 67 | 0 | 0 | 0 | 33 | 0 | 0 | 0 | 0 |
| only:foam | — | — | — | — | — | — | — | — | — | 17 | 0 | 33 | 0 | 0 | 0 | 0 |
| no:stones | 33 | 33 | 0 | 50 | 0 | 17 | 67 | 17 | 17 | 17 | 83 | 17 | 67 | 83 | 0 | 0 |

Without stones two of three late days are lost, without teachers about half of them. A single post wins nothing on most days; above half are the band alone on day 24, the drones on day 22 and the books on day 19. Without teachers more than half is still won on days 16, 18, 21, 25, 27 and 28.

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
| `easy`, `hard` of a day | `data/days.js` | The same for one level only: set last, when Medium is right |
| `slam` of a day | `data/days.js` | How hard the slammed door hits, on days 1–3: doing nothing has to be lost |
| `strong` of a day | `data/days.js` | Fewer zombies, each with more health and parts (not the bosses): how full the yard looks, nearly the same difficulty. More of it favours books and chalk, less of it splashes |
| `n`, `gap` and the lanes of a group | `data/days.js` | The shape of a day. A pack (gap 0.35–0.6 s in one lane) is what costs single lives and what walls, soap and splashes are for; the same zombies spread over all lanes (`'any'`) are much easier |
| the order inside the last wave | `data/days.js` | Big Guys first, runners last: a day ends within about 40 s after the last one came in |
| `parts` of a day | `data/days.js` | The first two waves; its weight grows as everything is reinvested |
| `drops`, `waveBonus`, `breakTime`, `boxes` | `data/days.js` | The special days (7, 14, 26, 28); `breakTime` 9 on days 23–30 |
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

1. `node school-defence/tools/day-bot.js --edge --at 0.8,0.9,1,1.1,1.2 --days N --difficulty medium --policy human --seeds 12`: won and stars at so many times the health. Take the factor where the stars are about 2.1 and multiply the day's `tough` by it. Then *human* on Easy (`easy`: danger in most games, still won) and *good* on Hard (`hard`: about 75 %).
2. When the stars are right and the day is dull, change the shape of the waves (which lanes, which kinds), not the health.
3. `--log --days N --difficulty medium --policy human --seed 2` prints the day step by step: where it breaks, and whether there was something to decide.
4. To try a constant without editing it: `SD_SET=SLAM_PARTS=60 node …/day-bot.js …`.
5. `--ways --few --days 26-30`, `--check`, then the tables here with seeds the day was not tuned on (`--from 101`).
