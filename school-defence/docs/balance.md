# School Defence: the balance

Part of [SPEC.md](../SPEC.md). What the numbers should give, what they give now (days 1–14), and which number does what. Measured with `node school-defence/tools/day-bot.js`; `--check` compares it with the goals (part of `tools/run-order.sh`), `--margin` shows how far each day is from its edge.

## The three players of the bot

They use only the public functions of `sim/`, one action in 0.7 s at most, stones as fast as the hero reloads with 70 % hits. Stars are spent as they come.

- **nothing**: builds nothing, throws nothing.
- **simple**: Chalk Throwers lane by lane, a stone every 1.6 s at the zombie nearest the school. No levels, walls, repairs, teachers, early waves.
- **good**: looks at the zombies in each lane, mixes posts, builds walls and soap, levels, repairs, uses teachers on packs, interrupts Jumpers, signs and bosses with stones, calls the next wave when it is calm. It never blinks: a good human player is somewhat below it.

## Goals

| Player | Easy | Medium | Hard |
|---|---|---|---|
| nothing | loses every day | loses | loses |
| simple | wins days 1–10 | wins the first days | loses most of the time from day 5 (half of day 7 at most) |
| good | wins all, 3 stars | wins all, 2–3 stars | wins most, with lives lost on the hardest days |

A day lasts 3–6 minutes at × 1 without early waves (day 1 about 1.5, days 2–3 2–3). The difficulty rises with a small relief on the day after a boss (6, 11). Parts are always short: about 25 in hand on average, no pile at the end. Zombies are in the yard from the first second of a wave.

## The table (campaign, 10 seeds)

Won · mean stars · lives lost; minutes, parts and the most zombies at once are of Medium.

**good**

| Day | Easy | Medium | Hard | Minutes | Parts left / mean | Most zombies (Medium) |
|---|---|---|---|---|---|---|
| 1 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 1.1 | 75 / 21 | 3 |
| 2 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 2.0 | 52 / 25 | 11 |
| 3 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 2.4 | 55 / 25 | 13 |
| 4 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 2.7★ · −0.3 | 3.0 | 60 / 24 | 20 |
| 5 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 2.9 | 60 / 23 | 21 |
| 6 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 2.1★ · −1.1 | 3.7 | 54 / 22 | 16 |
| 7 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 3.2 | 50 / 29 | 30 |
| 8 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 90 % · 2.3★ · −1.1 | 3.0 | 75 / 23 | 15 |
| 9 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 80 % · 2.4★ · −1.0 | 3.2 | 56 / 25 | 21 |
| 10 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 80 % · 2.4★ · −1.2 | 3.5 | 61 / 24 | 19 |
| 11 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 3.2 | 71 / 27 | 16 |
| 12 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 4.0 | 65 / 25 | 22 |
| 13 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 4.5 | 63 / 26 | 30 |
| 14 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 4.2 | 85 / 78 | 34 |

**simple**

| Day | Easy | Medium | Hard | Minutes | Parts left / mean | Most zombies (Medium) |
|---|---|---|---|---|---|---|
| 1 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 1.6 | 65 / 23 | 4 |
| 2 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 90 % · 1.5★ · −2.5 | 2.3 | 30 / 21 | 11 |
| 3 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 2.8 | 50 / 26 | 12 |
| 4 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ · −5.0 | 3.2 | 35 / 25 | 19 |
| 5 | 100 % · 3.0★ · −0.0 | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ · −5.0 | 3.6 | 80 / 23 | 24 |
| 6 | 100 % · 3.0★ · −0.0 | 60 % · 1.1★ · −4.7 | 0 % · 0.0★ · −5.7 | 5.1 | 41 / 23 | 35 |
| 7 | 100 % · 2.9★ · −0.1 | 90 % · 2.3★ · −2.0 | 40 % · 1.0★ · −3.9 | 4.5 | 518 / 259 | 44 |
| 8 | 100 % · 3.0★ · −0.0 | 50 % · 0.8★ · −5.5 | 0 % · 0.0★ · −6.0 | 5.0 | 44 / 24 | 37 |
| 9 | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ · −8.0 | 0 % · 0.0★ · −6.0 | 4.4 | 30 / 24 | 62 |
| 10 | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ · −8.0 | 0 % · 0.0★ · −6.0 | 3.7 | 31 / 25 | 50 |
| 11 | 40 % · 0.7★ · −9.1 | 0 % · 0.0★ · −8.0 | 0 % · 0.0★ · −6.0 | 3.1 | 29 / 27 | 54 |
| 12 | 100 % · 3.0★ · −0.0 | 0 % · 0.0★ · −8.0 | 0 % · 0.0★ · −6.0 | 3.7 | 28 / 24 | 81 |
| 13 | 0 % · 0.0★ · −11.0 | 0 % · 0.0★ · −8.0 | 0 % · 0.0★ · −6.0 | 2.0 | 36 / 24 | 52 |
| 14 | 100 % · 1.1★ · −6.7 | 0 % · 0.0★ · −8.0 | 0 % · 0.0★ · −6.0 | 4.2 | 200 / 186 | 64 |

**nothing** loses every day on every level.

Known: a player who builds only chalk hits a wall on day 11 (rain, Piggybacks) and day 13 (armour in the rain) even on Easy; these days ask for walls, tennis balls, books, teachers. On Hard the good player still wins most days with 3 stars: the edge of a day is sharp, few days are won with one or two lives left.

## The margin

How many times healthier the zombies may be before the player loses half of the days (6 seeds). 1.00 is the edge; 0.62 and 2.93 are the ends of the scale. This is the number to look at when a day is tuned: it moves smoothly where the win rate jumps from 100 % to 0.

| Day | simple: Easy | Medium | Hard | good: Easy | Medium | Hard |
|---|---|---|---|---|---|---|
| 1 | 2.93 | 2.78 | 1.45 | 2.93 | 2.93 | 1.86 |
| 2 | 2.93 | 1.77 | 1.02 | 2.93 | 1.86 | 1.24 |
| 3 | 2.52 | 1.60 | 1.07 | 2.93 | 1.86 | 1.31 |
| 4 | 1.77 | 1.18 | 0.79 | 2.52 | 1.68 | 1.02 |
| 5 | 1.38 | 0.92 | 0.62 | 2.28 | 1.60 | 1.02 |
| 6 | 1.52 | 1.02 | 0.68 | 2.52 | 1.60 | 1.07 |
| 7 | 2.16 | 1.68 | 0.92 | 2.93 | 2.65 | 1.77 |
| 8 | 1.31 | 0.97 | 0.65 | 2.65 | 1.68 | 1.07 |
| 9 | 1.13 | 0.72 | 0.62 | 2.78 | 1.77 | 1.24 |
| 10 | 1.13 | 0.83 | 0.62 | 2.16 | 1.52 | 1.07 |
| 11 | 1.02 | 0.68 | 0.62 | 2.93 | 2.16 | 1.45 |
| 12 | 1.07 | 0.72 | 0.62 | 2.39 | 1.60 | 1.13 |
| 13 | 0.68 | 0.62 | 0.62 | 2.39 | 1.60 | 1.13 |
| 14 | 1.13 | 0.68 | 0.62 | 2.93 | 2.65 | 1.68 |

## What each knob does

| Knob | Where | What it moves |
|---|---|---|
| `n` and `gap` of a wave | `data/days.js` | The main knob of one day. On day 9, 14 % more zombies took 10 % off the margin of the good player and 18 % off the simple one's |
| groups of one or two lanes | `data/days.js` | A push in one lane is much harder than the same zombies spread over all (`'any'`), and it is what costs single lives |
| `parts` of a day | `data/days.js` | The first two waves; its weight grows as everything is reinvested |
| `drops`, `waveBonus` of a day | `data/days.js` | The income of special days (7, 14, 28) |
| `boxes`, `BELT_PERIOD` | `data/days.js`, `constants.js` | Day 7: what the parents send and how fast |
| `rate`, `damage` of the Chalk Thrower | `data/posts.js` | Everything at once, most of all the simple player |
| `parts` of a zombie | `data/zombies.js` | The snowball: all of it goes into new posts, so a small change here is a big one in the last waves |
| `armour` of Bucket-head and Sign-bearer | `data/zombies.js` | Separates the simple player from the good one, hardly touches the good one |
| `SLAM_PUSH`, `SLAM_REACH`, `SLAM_BARRICADE` | `constants.js` | What a lost life buys. Without it a broken lane lost the day within seconds: a day was won with 3 stars or lost |
| `dodges` (Runner, Little one) | `data/zombies.js` | Gives the Desk Wall its job and lets single zombies through |
| `RAIN_CHALK`, puddles | `constants.js`, `data/days.js` | Rainy days ask for something else than chalk |
| `SLING_BASE`, `SLING_DAMAGE` | `constants.js` | Day 14; the base is the same for all, so a player without hero upgrades is not stuck |
| `DIFFICULTY` | `constants.js` | `hp` and `count` multiply; Medium to Hard is about a third of margin, Medium to Easy half as much again |

## How to tune a day

1. `node school-defence/tools/day-bot.js --margin --days N --difficulty medium --policy good,simple --seeds 6`; compare with the neighbours.
2. Change the waves, first the shape (which lanes, which kinds), then the numbers.
3. `--log --days N --difficulty hard --policy good --seed 2` prints the day step by step: where it breaks.
4. `--check`, then the table here.
