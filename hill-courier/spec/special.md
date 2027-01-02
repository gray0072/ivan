# The special delivery: a new road every day

After delivery No. 10 a red envelope hangs over the map. Behind it waits one road a day, made by the game: a customer, a load, two or three questions that want to be answered by one machine. Who delivers it gets new stars, and a stamp for the album. Nothing runs away: no clock on the envelope, no row of days that can break, and a day without a drive costs nothing.

## How a road is made

| Part | Where | What |
|---|---|---|
| Recipe | `data/special-roads.js` | one line a family: customer, two questions, the third one of level 3, the first delivery before which it can come, a seed and a time for each of the three levels |
| Road | `sim/special.js`, `Special.make(recipe)` | the pieces of a delivery with its `needs`; no `Date`, no chance: the same recipe is the same road everywhere, to the last digit (`sim-check.js`) |
| Calendar, pay, stamps | `core/daily.js` | `Daily` |
| Words | `data/special.js` | 28 customers (order, letter of thanks), 21 questions with two lines each, Greta's riddles where the general ones say too little |
| Screens | `ui/special.js`, `ui/stamps-special.js` | the envelope, its dialog, the page of the stamps, 28 drawings |

**The 21 questions** (`Special.ASKS`) are pieces that were measured for the deliveries: bog, beam, stumps, salt river, grating, sand, short lock, far buttons, rope bridge with a scale, thin ice, heavy scale, fence, slime with a hook, pull, bad air, wall, ice hill, river, mirror jump, ice slide, canyon. Each of them has its region, the parts that must be open for it, and what it needs. `Special.join` puts the needs of two into one machine: the stricter limit counts, two kinds of wheels become a pair on the axles and a spare pair in the bed (then there is a mailbox before the first question too), and what no machine can have at once gives no road (two gadgets, two engines, short and long). A question that everybody can do who can do the other one is not taken either.

Between the questions stand a mailbox, one or two soft pieces in the style of the region, coins. 200 to 325 m. The order of the questions is mixed by the seed.

**Three levels:** it gets harder with the number of special deliveries somebody has made (`SPECIAL.levels`: from the 6th and from the 16th), not with the day. Level 2 has stronger hills and longer questions, level 3 a third question.

## Why every road can be solved

The phone never invents a road: it takes a recipe from the list, and every recipe of the list was driven before by `tools/special-check.js --make`, with the parts and the upgrades of the time when it can come for the first time:

- a sensible machine that holds everything arrives: the bot on Medium within two tries, and a hand like a child's on Easy (it looks late, holds the gas, learns from failures) with a median of at most 3 tries of 5 children, 4 when the check drives it anew with 7 others;
- the usual machine, the owner's long turbos, and for each question the most sensible machine that lacks only its answer never arrive, with all upgrades and many tries;
- a seed that fails is thrown away and the next one is tried, at home and not on the phone. So there is nothing to replace in the game, and nobody sees another road than the others.

After a change of the sim, of `ASKS` or of the fillers: `special-check.js --n 9999 --prune --jobs 4` drives every road anew with the long trial (about 12 minutes on a free computer; `--quick`: the short one of the search) and takes the families off the list that fail; `--make` (more than an hour) makes a new list, `--make --add --strict` keeps the rows and looks for more with the long trial (`--only rosa --ask salt --per 1`: one more road with the salt river for Rosa). After both: `--mend` (no three questions twice), `--n 0 --mix` (words for the calendar), then `--n 0` must miss nothing. An id of a road holds its whole recipe, so a new list changes no road that somebody is driving today; a change of `sim/special.js` does.

## The calendar (`Daily.pick`)

Every pair of questions belongs to one of three groups, by a number made from its name; the days take the groups in turn. So the same two questions never come on two days in a row, whatever the player's state. The groups are made even by the word `SPECIAL.mix`; a word is good when the check finds no two days that look alike (at least a quarter of the ups and downs are others than the day before). Inside a group the days walk through the roads that can be done with the parts that are open: none comes again before all of them have come, and everybody with the same open regions and parts has the same road on the same day (the level, and with it the seed, depends on how many one has made). The road is written into the save for the day: a part that opens at noon does not change it.

**The clock** of the device gives only the number of the day. When it is wrong there is another road; a day that was paid once is not paid again when the clock goes back (`Save.data.special.days`, the last 60).

"One more" gives a practice road from a far part of the same list (`practice:` ids): the pay of a known road, no stars, no stamp.

## What it pays

The coins of such a road count like those of a known one (`PAY.again`), its stars like new ones, once a day. See "Coins" in [screens.md](screens.md) for the figures; `coins-check.js` lets the child and the good player make one a day.

## Adding things

- A question: an entry in `Special.ASKS` and its words in `SPECIAL.asks`, then `--make --add --ask <it>`.
- A customer: an entry in `SPECIAL.customers` (somebody of `STORY.people`, not before the delivery that shows the person), a drawing in `ui/stamps-special.js`, then `--make --only <name>`: it keeps the rows of the others.
- Both tables of languages.
