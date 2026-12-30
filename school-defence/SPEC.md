# School Defence — SPEC

Developer/agent spec for the `school-defence` project. Repo-wide conventions live in the root `SPEC.md` and `AGENTS.md`; this file only describes this game. Keep it in sync with the code.

> **Status (2026-12-30): all 30 days, both cartoons and three languages are built;** the game is improved in rounds, see [docs/rounds.md](docs/rounds.md) (the plan of the build: [spec/plan.md](spec/plan.md)). A Russian copy: [SPEC_RU.md](SPEC_RU.md) (not kept in sync). Every number here is a starting value: the balance bot and the playtests tune them in `constants.js` and `data/`; where a table here and the data differ, the data is right and the table is updated.

| Working on… | Read |
|---|---|
| any code | [spec/contracts.md](spec/contracts.md): the state, the data formats, the events, the art and render API |
| the next session | [spec/plan.md](spec/plan.md), [docs/super-mode-rules.md](docs/super-mode-rules.md) |

## Idea

A tower defence game for a child of 8–12 and an adult. A town is full of zombies; the pupils and the teachers are shut in their school. The lab on the radio says: **the vaccine will be ready in 30 days**. Every day is a level: zombies come from the gate on the right and walk left to the school. The player holds the school for 30 days.

- **Pupils build posts** in the schoolyard from school things: chalk, desks, water balloons, soap, balls, books, a physics-class generator.
- **The hero** is a boy or a girl on the school roof, picked and named by the player. A click or a tap on a zombie makes the hero throw a stone (later shoot a slingshot): that zombie **stumbles** — it stops for a moment.
- **Teachers help** with realistic "spells" on a cooldown: the chemistry teacher brews a sticky solution that slows, the PE teacher pumps a ball until it bursts with a bang and stuns.
- **The school is fortified and repaired**: every lane ends at a barricade that zombies break, the player repairs it during the day and makes it stronger between days.
- New zombies, posts and teachers open every day or two; every fifth day brings a **boss**; every seventh day is a **special day** with its own rules.

### The tone

A funny cartoon, nothing scary: no blood, no weapons that hurt people for real. A zombie is never killed: it is **knocked out** — stunned for good (it sits down with stars over its head and fades; Russian texts say «оглушён», never «убит»). Zombies do not eat anyone: they bang on posts and barricades. A pupil whose post is broken runs back into the school. On day 30 the vaccine **cures** everybody, the bosses too — the ending shows them back at their jobs.

### Humour

The game is a comedy, for the child and for the adult beside them. The joke never hides what to do: the name of a thing, its price and its effect stay plain, the joke is in the second line, the picture or the sound.

- **Random hero names** (`data/names.js`, a list per language, not translated word by word): a dice button beside the name field, a new one on every tap, never the same twice in a row. Two parts put together ("Captain Sock", "Professor Pancake", "Agent Noodle"; «Капитан Носок», «Агент Пельмень», «Профессор Блин»; "Kapten Strumpa", "Agent Köttbulle") or a ready one; 16 letters at most, right for a boy and a girl, at least 200 combinations in each language.
- **Zombies are sleepy grown-ups with old habits**: the office worker carries a mug, the granny shakes her bag, the postman still delivers letters to the barricade, the Football player bows to the stands. A stumble has small random gags (a hat slides down, a tooth-brush falls out, birds instead of stars). Once in a while a zombie says a short thing in a bubble: "Braaains… or a bun?", "Is it Monday?", "I only want to return a book".
- **The radio** tells the news of the day in one or two lines with a dry joke ("The mayor asks everybody to stay calm. The mayor has bitten the microphone.").
- **The teachers talk like teachers** when used: "This will be in the test!", "Who ran in the corridor?", "Soup first, questions later."
- **The cards** end with a "Teacher's note": a report-card remark on each zombie and post ("Runner. Sport: A. Manners: F.").
- **The results** give a funny school award that comes from what really happened in the day ("Order of the Wet Trousers: 40 zombies soaked", "Best thrower: 87 stones", "Carpenter of the day: 12 repairs"), and after a loss a kind one ("The zombies got in and are now doing homework. They hate it.").
- **Loading and pause lines**, a school joke each.

Rules: short, kind, about school life and absurd things; nobody is laughed at for looks, weight, age, illness, country or family; no toilet jokes beyond wet trousers, no insults. A joke is written anew in each language, not translated literally; a pun that does not work is replaced by another. A line repeats at most once in a few days: every pool has at least 12 lines. Bubbles are rare (one in 10 s at most), never cover a control and never carry what the player has to know.

As built: 309 lines in each language (`data/jokes.js`). A zombie speaks every 12–26 s (60 % of the time a line of its own kind), a teacher when used, if 10 s have passed since the last bubble; a line of a zombie comes again only after 80 % of its list was told, over the days too; a bubble stays 2.5 s, lies under every control, takes no tap, goes when a control comes where it stands and hides no zombie in the first 3 cells before the school. A teacher speaks beside the button in the bar; over the button only when the ability did not go there and nobody walks there; else in the strip (`ui/bubbles.js`). A line comes back only after half of its pool was told. **The awards:** `AWARDS` in `data/jokes.js` says for each of the 36 which figure of the day it needs and its rank; the highest rank that is true wins, and the last 6 given wait while another one is true, so that they take turns.

### Taken from other games

| From | The idea | Here |
|---|---|---|
| Plants vs. Zombies | lanes on a grid, one new thing per level, a pick of cards before a level, special levels (a conveyor), an almanac | 5 lanes × 9 cells, the 30 days, the loadout, the special days, the cards of zombies and posts |
| Kingdom Rush | free abilities on a cooldown, stars spent on upgrades that can be taken back, calling a wave early for a bonus, a choice of two at the top level of a tower | the teachers, the Upgrades board, **Next wave now**, the masteries |
| Bloons TD | an enemy that splits into smaller ones, an enemy only some towers can hit | the Piggyback, the Balloon zombie |
| Defense Grid | a mistake can be put right | a broken barricade is rebuilt; lives, not one hit |
| Own | the player's finger is a unit: the stone interrupts what a zombie is doing | a Jumper drops its pole, a Shouter goes quiet, a boss's move is stopped |

## Screens

- **Start screen:** the language switcher (EN · RU · SV), the logo, **Play** (the first time: "Who defends the school?" — a boy or a girl, two pictures side by side, and the name, a text field of 16 letters at most, filled with a funny random name, and a dice button for another one ([Humour](#humour)); later it reads **Continue · Day N**), the difficulty toggles (Easy / Medium / Hard with a line on what they change), Sound On / Off, the hero's picture and name (tap to change either, at any time), **How to play**. Behind it the yard on a quiet morning with a few sleepy zombies.
- **Calendar:** the month as a calendar sheet of 30 days (a 7 × 5 grid). A day's cell: its number, the stars won, a boss or special-day mark, a medal in the colour of the hardest level it was won on. The next day is highlighted; the days after it are closed. A bar above: "The vaccine: 40 % ready · 18 days to go". Buttons: **Play day N** (first), **Upgrades** (with the number of free stars; shown after day 2; until the board was opened once, the button jumps and says what the stars are for, here and on the results), **Cards** (the zombies and posts met so far). A day already won can be played again for more stars.
- **Briefing** (before a day): the day's name and its one-line story (a radio message to the hero by name), **who is coming** (the zombies' pictures; a new one is marked and opens its card), the weather with what it changes (nothing is said of a clear day), the new thing of the day as a card. The advice against a zombie names only what can be had on that day (`ui/advice.js`; `tools/advice-check.js` reads every line on every day): only the boxes of the belt on day 7, only stones on day 14. The card of a zombie is read without scrolling: from five kinds up the pictures are smaller, the card of a boss stands on the left. From day 16 the **loadout**: 6 posts out of those open; from day 15 3 teachers out of those open (the last pick is remembered). On the day of a boss the Desk Wall is in the bag when it is open, whatever was picked before: a desk in front of a boss wins time. It takes the place of the first post that nobody recommends against those who come; who leaves it at home on that day is not asked again. **Start** (default).
- **Battle:** the yard fills the screen (see [The field](#the-field)). The HUD at the top: "Day 12 / 30", the wave bar ("Wave 2 / 5" with a flag for every wave and a big flag for the last), the parts, the lives as hearts, the speed button (× 1 / × 2), the pause button. The bottom bar: the post cards on the left (picture, price; grey with the price in red when the parts are short), then the teacher buttons (picture, a cooldown ring), and at its right end, under the gate, the one button of time: **Start the day** before the first wave, **Next wave: 12 s · +24** in a break (in the bar and not over the yard, so that it never covers a lane). While a boss is in the yard its health bar takes the place of the wave bar. Left of a barricade under 85 % of its health (or broken), on the wall of the school where no zombie comes, stands its repair button with the price, at least 40 px. **What is said hides no lane:** news stand in the strip for two seconds, in the place of the wave bar; hints and refusals in the free middle of the bottom bar, or in the strip when the cards fill the bar; only the last wave, a boss, the cure and the end get a big banner over the yard, and it jumps into the strip as soon as somebody walks under it. "A zombie got into the school!" is said once in 9 s at most and from the second time on for a second only: the strip belongs to the waves and to the health of the boss. No text names a lane by a number: a barricade in danger has a red sign over it, a broken one flashes its whole lane red. A wave cleared while others are still in the yard is a small "+25" at the counter.
- **Post card** (a tap on a post): its name and level, **Upgrade** with the price and what it gives (at level 3: the two masteries side by side), **Sell +N** (a second tap confirms). A price that cannot be paid says how much is short. The card opens beside the post and never covers it. The card with the two masteries has two texts to read and is as wide as three lanes are high: while it is open in a running day the clock goes at `CARD_PACE` 0.25 of its speed and the speed button shows × ¼. (Smaller letters would be too small on a phone, and a yard with the posts of the last weeks has no free side.)
- **Pause dialog:** Continue (default), Restart the day, Calendar, Sound On / Off. Hiding the page pauses the day.
- **Results:** "Day 12 survived!" with the stars and what they were given for, the reward card (a new post or teacher), the next radio line, **Next day** (default) / Upgrades / Calendar. Or "The school is overrun": the yard in small with the lane that let most of them in in red, who got in and how many, and what stops the most frequent of them among the posts and teachers the player has (or, for a lane where no post that shoots was built all day, to put one there; for one whose posts were broken, how to keep them: a wall, a stone, repairs); of lanes that let in as many, the one of the last life. When a boss ended the day the card is about the boss alone: its face, its lane in red, how close it was (a bar of the strength it had left, and that in words: "So close! This boss had one spoonful of strength left."), what stops it, and how desks win time against it (`Advice.lost()`). Who stopped at least 60 % of its moves (of three or more) is not sent for stones again: the card says well done, and then what is new to try — more posts that shoot into its lane (fewer than four there), higher levels, or the teachers kept for the moment when it stands at the posts; who built three desks in its lane does not read about desks. Then the difficulty toggles (pre-selected), **Try again** (default) / Calendar. A note when cheats were used.
- **Upgrades** (the board in the staff room): four tabs — Hero, Teachers, School, and the list of what is bought. What can be bought now is at the top; before day 4 the Teachers tab says that they are still marking tests; **Take all stars back** returns every star (free, any time between days).
- **Cards:** every zombie and post met so far — its picture, what it does, what stops it.
- **Intro** and **Ending**: two short cartoons ([The cartoons](#the-cartoons)). After the ending: the total of stars, the days still without three stars, **Calendar**.

## The cartoons

Two animated stories drawn by code with the game's own figures (`ui/cartoon.js` plays the scenes of `data/cartoons.js`), like a page of a comic: a picture, under it a strip with one short line of text, no speech. Everything can be understood without reading. A tap, Space or → goes to the next scene; **Skip** (or Esc) is always in the corner. Both can be watched again from the start screen (the ending after it was seen once). Sounds follow the Sound switch. A hidden page pauses them. The hero has the look and the name the player gave.

- **The rules of a gag:** every scene has one, with a beat of stillness before it and after it. The **cat sleeps in every scene** of both films, whatever happens beside it, and wakes up only in the last one.
- **Intro** (about 45 s, once, after the hero is picked and named, before day 1): 1. a sunny school morning, the hero runs in with a toast in the mouth, the homework flies out of the bag, the bell rings, the toast flies up; 2. at the town fair somebody trips over a can and drops a crate of "Super Cola X", a green cloud, people turn green and yawn one after another; 3. the whole town comes to the school door in a polite queue, fast asleep, the teacher shuts the doors, the first one knocks, the one who jumps the queue gets granny's handbag and goes to its end; 4. the radio in the staff room, its words also as pictures in a bubble: "The vaccine will be ready in 30 days. Hold on!" — then a knob falls off, the aerial, all the rest; 5. the pupils carry desks and chalk (and the cat on a desk), the hero climbs to the roof, tries to lift a boulder and takes the small stone beside it; 6. the calendar opens at day 1, a zombie reads along and yawns.
- **Ending** (about 65 s, after day 30): 1. sunrise, the helicopter over the yard, the vaccine in a pink rain; a zombie opens an umbrella, the wind of the helicopter turns it inside out; 2. a sneeze goes down the row and every one it reaches is a person again; the last one keeps all waiting, then looks at the watch and runs to work, 30 days late; 3. the bosses at their jobs again: the Strongman lifts a barbell with two pupils and the cat and waves with the free hand, the school bus is on time, the Rock Star plays and the builder's wall loses bricks at each chord, the circus fires its artist round the world and he lands from the other side, the Mayor gives the hero a medal that is too heavy; 4. "cheese": the last one runs into the photo at the last moment, somebody flies through it; the photo on the wall, the hero's name on the frame; 5. the calendar's last leaf falls: "Day 31: a normal school day. Homework: page 12.", the cat opens an eye, looks round, yawns and sleeps on.
- From scene to scene: a plain cut, a sponge that wipes the picture off like a blackboard, a zombie walking by right before the camera, a pink puff, a star.
- The camera always shows 720 × 340 units of the world at zoom 1; a phone sees more at the sides, a computer more above, so nothing that matters may stand outside that part.

## The field

- A side-on view of the schoolyard, drawn with Canvas 2D, all procedural (no image files). The **school** stands on the left: its wall with five doors and windows, each closed by a **barricade**; the hero stands on the roof. The **gate** and the street are on the right.
- `LANES` 5 lanes, `COLS` 9 cells in a lane. Column 1 is next to the barricade, column 9 at the gate. Posts are built in columns 1–8. Day 1 uses one lane (the middle), days 2–3 three, from day 4 all five; the closed lanes are flowerbeds.
- The whole field is always on screen, with no scrolling. On the reference phone (873 × 393) a lane is about 47 px high and a cell 66 px wide, so that over the top lane a head with a bucket and its health bar are seen whole (the tallest of that lane — a balloon, an artist on stilts — are drawn lower and smaller, by a third at most on a phone; bosses do not walk there); the HUD and the bottom bar keep clear of the safe-area insets.
- **A crowd is a crowd:** zombies of a lane that stand together are drawn in three rows and a little one behind the other, back towards the gate by 1.3 cells at most, so that the heads can be counted. Only the picture moves, not the rules, and a tap finds the zombie where it is drawn. Of health bars that lie on each other one is shown, that of the front zombie or of the one hit. **A crowd can be read** (`tools/crowd-check.js` measures it at the fullest moments of days 12, 14, 24 and 28):
  - *Whom do I hit?* The stone goes to the zombie whose picture is on top under the finger, its hat and its road sign too (goal: 9 of 10 points of the crowd). For half a second after a tap it is drawn over the whole crowd with a yellow line round it; so is the one under the mouse.
  - *Which lane is breaking?* The lane where a door, or the wall of posts before it, falls next has red ground from the door to its first zombie and a big red sign with "!" that beats; other lanes in danger have a small one that stands still. One lane at most is the worst (`render/danger.js`).
  - *What was that?* One number for each lane: damage that comes at the same moment is one sum, parts are one sum, and numbers of two lanes never lie on each other. A door that slams shows no number.
  - Everybody is drawn up to 16 % smaller while 3 to 7 of a lane stand within a cell, and Big Guys and Piggybacks always 12–14 % smaller, so that the posts of the next lane are seen.
- Some days have cells where nothing can be built (a puddle, a sandpit, a bench). They are part of the day's data.

## A day

1. **Getting ready.** The day starts paused: the player builds with the starting parts for as long as they like. **Start the day** (or the first wave's timer on Hard) lets the zombies in.
2. **Waves.** 3 waves on day 1, up to 10 on day 30. A wave is groups of zombies written by hand in `data/days.js` (kind, count, lanes, gaps). A zombie's lane is shown a moment before it enters (a shadow at the gate). There is always somebody in the yard and never too many: when it is empty the next one comes at once, with `CROWD_MAX` 40 in it the next ones wait outside. From day 4 most days have fewer zombies than their strength would need, each with more health and parts (`strong` in `data/days.js`); the health of a day grows with the posts (`tough`), smoothly: the same zombie has at most about a quarter more or less health than the day before, up to 30 % less after a boss (`tools/sim-check.js`).
3. **Breaks.** After a wave's last zombie enters, a break of `WAVE_BREAK` 12 s (4–10 from day 5 on, `breakTime` in `data/days.js`). The zombies of the wave are still in the yard then: one wave runs into the next. While more than `CROWD` 12 zombies are in the yard its clock runs at `CROWD_CLOCK` 0.7 of its speed: a player who falls behind gets time. **Next wave now** ends it and pays `EARLY_BONUS` 2 parts for each second left.
4. **The last wave** is announced ("The last wave!"). A boss comes in it.
5. **The end.** The day is won when the last wave is in and no zombie is left; it is lost when the lives reach 0. A day takes 3–5.5 minutes at × 1: 2–3 on the first two, up to 6.5 with a boss, about 7 on day 30.

The day is not saved in the middle: leaving it loses it.

## Parts

The only resource inside a day, drawn as a nut and bolt. A day gives its starting parts (`parts` in `data/days.js`: 100 on day 1, 270–340 in week 2, 450–650 in weeks 3–4). A knocked-out zombie drops parts (they fly to the counter by themselves, no tap). A wave cleared pays `WAVE_BONUS` 25. Parts do not carry over to the next day.

Spent on: building a post, upgrading a post, repairing a barricade.

## The hero

- A boy or a girl on the school roof (`hero.look`: `boy` / `girl`; the same rules for both). The player gives the name; it shows on the banner, in the radio messages, on the results and in the ending. No text tells the hero's gender (in Russian no past forms with the name: «{name}, держись!», not «{name} справился»).
- **A click or a tap on a zombie** throws a stone at it. The stone always reaches the zombie it was thrown at (it follows it, `STONE_FLIGHT` 0.25 s). The zombie **stumbles**: it stops for `STUMBLE_TIME` 1.0 s and takes `STONE_DMG` 5. Then it cannot stumble again for `STUMBLE_IMMUNE` 2 s, so one zombie cannot be held forever.
- The hero reloads in `HERO_RELOAD` 0.5 s. **Holding** the finger or the button keeps throwing at the zombie nearest to it.
- A touch counts within `TAP_RADIUS` 28 px of the picture of a zombie (`TAP_BESIDE` 10 px while the finger is on a post, so that the post is easy to hit). Of several under the finger the one whose middle is nearest is meant; beside them the nearest one; of those as near (`TAP_SAME` 8 px), the one nearest the school. **The finger on a zombie always means the zombie**, at a barricade too: whole, damaged or broken. **A boss is two lanes tall:** he, his float, his balloons and his cannon are zombie wherever they are drawn, over the posts of other lanes too, and so is everybody taller than 120 art units (`render/bodies.js` measures the drawn figure); a post behind him opens by a tap on a part he does not cover. While he prepares a move, the sign of the stone over him counts, too. A tap made while the hero reloads is kept for `STONE_WAIT` 0.6 s.
- **A stone interrupts**: a Jumper drops its pole (in the air it falls back in front of the post), a Balloon zombie's balloon pops, a Sign-bearer lowers the sign for 2 s, a Shouter is quiet for 4 s, a Football player's charge ends, a boss's move that is being prepared is cancelled.
- The hero is never attacked and does not move.

Bought with stars, in this order (each needs the one before):

| | Upgrade | Gives | Stars |
|---|---|---|---|
| 1 | **Slingshot** | damage 5 → 12, the shot flies twice as fast | 2 |
| 2 | **Quick hands** | reload 0.5 → 0.35 s | 3 |
| 3 | **Glass marbles** | stumble 1.0 → 1.5 s, damage 12 → 20 | 3 |
| 4 | **Ricochet** | the shot bounces to one more zombie within 1.5 cells | 4 |
| 5 | **Big shot** | every 8th shot is a chestnut: 60 damage and a push back of one cell | 5 |

## Posts

A post takes one cell. To build: pick a card in the bottom bar, then tap a free cell (the cells where it can stand light up); a second tap on the card or Esc cancels (on days 1–2, `KEEP_PICK_DAYS`, a second tap keeps it). Zombies stop at a post and bang on it; at 0 health it falls, the pupil runs to the school and the cell is free again.

**Kinds of hit:** *light* (chalk, tennis balls, the stone), *heavy* (books, a football), *splash* (balloons, foam, a burst), *zap* (the generator). Light hits do a quarter of their damage to armour (`LIGHT_VS_ARMOUR`). Straight shots fly along the lane and hit the first zombie; lobbed ones fall from above. A splash does half to those further than half of its radius from the middle.

**The range** is counted in cells ahead of the post (`range` in `data/posts.js`; half a cell more with each level for the Chalk Thrower, the catapult, the Ball Launcher and the generator), and no post hits anybody beyond the last cell: zombies always cross a part of the yard. So a post further forward reaches further and stands in more danger. The hero's stone reaches everywhere.

A post that falls returns half of everything spent on it (`FALL_SHARE`): the pupil carries the parts back.

| # | Post | Opens | Price | What it does (level 1) | Range | Health |
|---|---|---|---|---|---|---|
| 1 | **Chalk Thrower** | day 1 | 50 | A straight light shot at the first zombie in its lane: 20 damage every 1.8 s | 5 | 110 |
| 2 | **Desk Wall** | day 3 | 30 | Blocks the lane. Does not shoot | — | 1 000 |
| 3 | **Water Balloon Catapult** | after day 5 | 125 | A lobbed splash every 3 s: 26 damage within 1 cell (the lanes beside too). Hit zombies are **wet** for 5 s | 5 | 110 |
| 4 | **Soapy Floor** | day 8 | 25 | A floor, not a block: zombies on it walk at 0.4 of their speed (0.3, 0.2 at levels 2 and 3); Runners, Jumpers and charging zombies slip (a stumble of 2.5 s and 45 damage, once each). Cannot be attacked | — | — |
| 5 | **Ball Launcher** | day 11 | 100 | Tennis balls: 11 light damage, 3.5 a second. Good against the fast and the many | 4 | 110 |
| 6 | **Book Tower** | day 13 | 130 | Drops an encyclopedia on a zombie ahead: 115 heavy damage every 3 s. A wall too, too tall to jump over | 4 | 200 |
| 7 | **Static Generator** | day 16 | 150 | A zap every 2 s that jumps to 3 zombies within 2 cells, in any lane: 26, a fifth less with every jump, twice as much on a wet zombie. Lights the cells around it at night | 4 | 110 |
| 8 | **School Band** | day 18 | 110 | Every 6 s a wave of sound in its lane and the two beside it: pushes back 1 cell, 16 damage. Whoever was pushed holds its ears for 10 s and cannot be pushed again | 3 | 110 |
| 9 | **Drone Pad** | after day 21 | 150 | A drone flies over its lane and the two beside it and drops a water bag on the zombie nearest the school every 2 s: 75 damage. Hits Balloon zombies, passes signs | 6 | 110 |
| 10 | **Foam Volcano** | day 24 | 160 | Soda and vinegar: a jet of foam that hits every zombie in it, 25 damage a second, and slows by 20 % | 3 | 110 |

### Levels and masteries

A tap on a post opens its card. **Level 2** (from day 2, 60 % of the price) and **level 3** (from day 8, 100 % of the price) each add about half to its damage and health (a Desk Wall: 1 700, 2 800) and change its look. At level 3 the post takes **one of two masteries** (from day 16, 120 % of the price); the choice cannot be changed, only by selling the post. **Sell** returns 70 % of everything spent on it, times the share of health it has left (so selling is not a repair).

| Post | Mastery A | Mastery B |
|---|---|---|
| Chalk Thrower | **Chalk storm** — twice as fast | **Eraser cloud** — every 4th shot is a dusty eraser: zombies in that cell cough and cannot bang for 3 s |
| Desk Wall | **Lockers** — 6 000 health, too tall to jump over, stops a cart | **Springboard** — 4 200 health, every 5 s throws the zombie banging on it back 3 cells |
| Water Balloon Catapult | **Big bucket** — the splash reaches 1.3 cells | **Paint balloons** — painted zombies cannot see for 4 s: half speed, and a sign or a megaphone does not work |
| Soapy Floor | **Long slide** — a zombie that slips slides back 2 cells | **Super glue** — holds one zombie for 4 s every 8 s; stops carts and charges |
| Ball Launcher | **Football cannon** — every 3 s a football: 60 heavy damage and a push back of 1 cell | **Twin launcher** — shoots in the two lanes beside it too |
| Book Tower | **Dictionary** — every 3rd book does 350 and breaks any armour whole | **Shelf drop** — a book hits every zombie within 2 cells ahead |
| Static Generator | **Big coil** — the zap jumps to 6 zombies | **Magnet** — every 3 s pulls a bucket, a helmet or a sign off a zombie within 2 cells (of the Digger's bucket 250) |
| School Band | **Tuba** — pushes back 2 cells | **Drums** — a stun of 1.5 s instead of the push, and posts within 1 cell shoot 20 % faster |
| Drone Pad | **Second drone** | **Net** — every 8 s nets one zombie for 5 s (not a boss) |
| Foam Volcano | **Cola geyser** — every 5 s a burst: 150 damage to all 3 cells | **Fire extinguisher** — the foam slows by 60 % |

## Teachers

Free abilities on a cooldown. Tap the teacher's button, then the place on the field (the area is drawn under the finger); a second tap on the button cancels. At most three teachers go into a day.

| # | Teacher | Opens | Ability | Cooldown |
|---|---|---|---|---|
| 1 | **Chemistry teacher** | day 4 | **Sticky solution** — a flask breaks into a puddle 1.5 cells around: zombies in it walk 60 % slower, for 10 s | 30 s |
| 2 | **Craft teacher** | after day 7 | **Quick repair** — pick a lane: its barricade and every post in it are whole again | 45 s |
| 3 | **PE teacher** | after day 10 | **Burst ball** — a ball pumped too hard bursts where it lands: 120 damage and a stun of 3 s within 1.5 cells | 35 s |
| 4 | **Cook** | after day 14 | **Soup pot** — a pot of soup on a cell: zombies within 3 cells in that lane and the two beside it hurry to it (four times as fast) and eat until the 6 s are over. Bosses do not care | 45 s |
| 5 | **Physics teacher** | after day 20 | **Power surge** — posts within 1.5 cells work twice as fast for 10 s | 45 s |
| 6 | **Head teacher** | after day 25 | **School bell** — every zombie on the field covers its ears: a stumble of 3 s and a step back of 1 cell | 90 s |

Each teacher has two upgrades on the Upgrades board (2 and 3 stars): the first makes the ability bigger or longer (the puddle 2 cells, the repair also heals the two lanes beside by half, the ball stuns for 4.5 s, the soup holds for 9 s, the surge lasts 12 s, the bell pushes 2 cells), the second cuts the cooldown by 25 %.

## The school

- **A barricade** closes each lane at the school wall: `BARRICADE_HP` 200 (desks). Zombies stop at it and bang. A tap on its repair button, or on the damaged barricade itself where no zombie is, repairs it for `REPAIR_PRICE` 1 part per 4 health (the button shows the price and repairs as much as the parts allow). A broken barricade is first put up again in a hurry, to `REBUILD_SHARE` half of its health for the same price a health (25 parts at the start, 69 with Lockers, 100 with Steel shutters); the button then shows the price of the other half, and the next repair makes it whole.
- **Lives.** A zombie that walks through a broken barricade gets into the school: one life is lost (a boss takes all of them), and the zombie is gone. Then **the door is slammed**: the other zombies in that lane (`SLAM_REACH` 9 cells) fall asleep, not a boss; everybody empties their pockets (`SLAM_PARTS` 40 parts and `SLAM_PARTS_DAY` 4 more for each day: 44 on day 1, 160 on day 30; twice as many on Easy) and the barricade is whole again (a cupboard in front of the door). From the 4th life lost in a day on (the 9th on Easy; `slamFull` in `DIFFICULTY`) the others are only thrown back `SLAM_PUSH` 4 cells and lose 0.6 of their health (`SLAM_LATER`); on days 1–3 always, and only 0.3, 0.3 and 0.6 (`slam` in `data/days.js`), so that doing nothing is not enough. So a broken lane costs lives one by one and leaves time to mend it. The lives are full again every day.
- **Fortifying** is done between days, with stars (below): stronger barricades, more lives, the caretaker's mop.

## Zombies

Speed is in cells a second. "Bang" is damage a second to a post or a barricade.

| Zombie | From | Health | Speed | Bang | Parts | What is special | What stops it |
|---|---|---|---|---|---|---|---|
| **Walker** | day 1 | 100 | 0.20 | 20 | 5 | Nothing | Anything |
| **Runner** (in a tracksuit) | day 3 | 70 | 0.45 | 15 | 5 | Fast; runs round posts, only a wall (Desk Wall, Book Tower) stops it | A wall, the stone, Soapy Floor, Ball Launcher |
| **Bucket-head** | day 6 | 100 + 170 armour | 0.20 | 20 | 10 | A bucket on the head: light hits do 0.25 | Books, the catapult, the Magnet |
| **Jumper** (with a pole) | day 8 | 110 | 0.35, then 0.20 | 20 | 8 | Jumps over the first post it meets | The stone (drops the pole), Soapy Floor, a tall post |
| **Sign-bearer** | day 9 | 120 + a sign of 250 | 0.18 | 20 | 10 | A road sign in front stops straight shots (the whole damage goes to the sign) | Lobbed hits, the zap, the stone (lowers the sign) |
| **Piggyback** | day 11 | 200, then 40 | 0.18, then 0.50 | 15, then 25 | 8 + 3 | Carries a small zombie that runs on (round posts, like a Runner) when the big one is knocked out | Splash knocks out both, the stone for the small one |
| **Big Guy** | day 12 | 650 | 0.12 | 40 | 25 | Slow, strong; a splash does 0.3, a book half as much again | Books, a wall and many shooters, the solution |
| **Balloon zombie** | day 17 | 70 | 0.25 | 20 | 8 | Floats over posts, walls and floors; straight shots miss; lands inside the school | The stone (pops the balloon: it falls and walks), the zap, the drone |
| **Rubber suit** | day 18 | 220 | 0.20 | 20 | 12 | Cannot be slowed or made wet, never slips; a zap and a splash do 0.2 | Plain damage: chalk, balls, books |
| **Shouter** (with a megaphone) | day 19 | 150 | 0.20 | 15 | 15 | Zombies within 1.5 cells walk 40 % faster | The stone (quiet for 4 s), knock it out first |
| **Football player** | day 22 | 250 + 100 armour | 0.60, then 0.22 | 30 | 15 | Charges; the first thing it runs into takes 150 at once | The stone, Soapy Floor, Super glue (end the charge), a wall |
| **Cart pusher** | day 23 | 200 + a cart of 300 | 0.25 | 20 | 18 | The cart takes straight shots, flattens the first post it reaches and is left behind; a barricade takes 100 | Lockers, Super glue, splash and zap past the cart |

## Bosses

A boss comes with the last wave of every fifth day. It has a health bar at the top of the screen, stumbles for only 0.3 s, cannot be pushed, netted or lured, and takes every life if it gets into the school. **That is said before, during and after:** on its card in the briefing (open by itself on the day of a boss) and in the Cards, in How to play; when it is `BOSS_NEAR` 2 cells from the door, by its red lane with arrows to the door, its face on the door, a siren (again at each bang on the barricade) and one line in the strip; on the lost screen. A desk on its way wins time: 10–20 s each against the Strongman, the School Bus, the Rock Star and the Circus, 5 s against the Mayor, 2 s against the Digger (9 s with a stone for every dig). Each one teaches one skill. **A boss's move is always announced at least 1.2 s before it happens** (`castTime` × `castHit`), and a stone or a stun in that time cancels it, unless the table says otherwise.

| Day | Boss | Health | What it does | The lesson |
|---|---|---|---|---|
| 5 | **The Strongman** | 1 500 | Walks slowly down a lane; every 8 s lifts a dumbbell for 1.4 s and throws it at the nearest post in any lane (100 damage); a stone while it is up makes him drop it, the next one comes after 5 s | Put all the fire in one lane; walls and repairs |
| 10 | **The School Bus** | 2 500 | Stops in the yard (column 8) across two lanes and lets out 4 zombies every 12 s; honks and moves to other lanes every 25 s (a stone while it honks makes it stay; next try after 15 s). After 70 s it loses patience and rolls slowly to the school, so the day always ends. At 0 the driver (a Big Guy) climbs out | Splash on a pack; a defence in every lane |
| 15 | **The Rock Star** | 3 000 | Walks with a crowd of Runners. Every 10 s lifts the guitar for 1.5 s, then plays (0.4 s more): the posts in three lanes stop for 4 s and every zombie is 50 % faster for 4 s | A stone while the guitar is up cancels the chord |
| 20 | **The Digger** | 4 000 + 1 000 armour | A zombie builder in a small digger: takes the post it reaches into the bucket for 1.6 s and throws it away, however strong it is (a stone makes it put the post back; the next try after 4 s, between two posts 5 s), hits a barricade for 150 a second, covers itself with the bucket from straight shots | Heavy and lobbed hits, the Magnet, the Burst ball |
| 25 | **The Circus** | 3 500 | The Ringmaster stands in the yard (column 8). Every 8 s, after 1.4 s of warning, in turn: a zombie from the cannon, two acrobats (Jumpers), the cannon, a stilt-walker that steps over low posts. The place where the flying one will land (behind the posts) is marked, over the posts; the one in the air is drawn over everything, with the ring and the stone of a boss's warning. A stone does not stop the show, but it knocks the flying one down. After 75 s the Ringmaster loses patience and walks to the school | A stone knocks the flying one down early; tall posts; the drone |
| 30 | **The Mayor** | 6 000, three parts | 1. A parade float with loudspeakers behind 8 balloons: straight shots only pop them (120 damage each), a stone pops one at once, one comes back every 4 s. 2. At half of the health the Mayor walks on with 4 Sign-bearers. In both parts every 11 s a march or a speech makes everybody 40 % faster for 4 s, a speech also calls 2 more Sign-bearers (a stone stops it). 3. At 0 it is dawn: the night is over, everybody stands for 3 s and looks at the helicopter, no hit hurts anybody any more and the posts stop; now every tap throws the vaccine (every 0.3 s) and **cures** a zombie. A last crowd of 15–20 of every kind (`dawn` of day 30 in `data/days.js`) walks in over about ten seconds, up to the first post or the door, and waits there with a hand up, both feet on the ground (nobody walks on the spot), while the pupils at the posts jump for joy: from dawn on only the Mayor can get in, and needs at least `CURE_TIME` 45 s for it. The town needs 36 doses, about 20–25 s of tapping (the bar shows how many are left): each one counts, whoever gets it, and with the last one the Mayor and everybody else are well: they stand in the yard and wave for `DAY_CURED_WAIT` 5.2 s before the results open (a calm tap goes on; the last taps of the cure do not). His balloons have lights in the dark, and the hint about them comes when he is seen. From dawn on no tap on the yard opens the card of a post: it is a dose for the zombie under the finger, and beside everybody for the nearest one | Everything learnt |

Every boss comes in with a show of about two seconds (`render/shows.js`): the Rock Star with three spotlights, the Digger with an orange lamp and flying earth, the Circus with bunting and confetti, the Mayor with a red carpet and fireworks. The day goes on under it and takes every tap, so there is nothing to skip. While a move is announced a ring runs round a stone over the boss: it closes when the time is up, and a stone before that says "Stopped!". A boss that falls asleep gets a short slow motion and confetti. In the third part the Mayor's bar turns pink and counts the doses.

The Strongman and the School Bus come back as guests on day 29 (`guest()` in `data/days.js`): one that gets in takes 3 lives, not all.

## Weather

| Weather | From | What it changes |
|---|---|---|
| **Clear** | day 1 | Nothing |
| **Rain** | day 8 | Every zombie is wet (the zap does double). Chalk is soggy: the Chalk Thrower does 25 % less. A few cells are puddles: nothing is built there, zombies wade at 70 % speed |
| **Night** | day 16 | Light reaches 4 columns from the school, 1 cell around every post (2 around a Static Generator, 1 around a flying drone) and around the yard's lamps. In the dark only a zombie's eyes are seen, not its kind. Posts do not shoot into the dark; the hero can (aim at the eyes) |

Night and rain come together on days 24 and 29. Day 15 ends in a dusk (a picture only), day 30 in a dawn.

What is lit on the screen is exactly what the posts can shoot at (`render/light.js` asks the rules). A post whose zombie stands in the dark shows a question mark (six times a day at most); while a card is picked the dark is thinner and the place shows the light the post would give.

## The 30 days

"Opens" is ready at the start of that day; "Reward" is given for winning it and is first used the next day. Lanes: 1 on day 1, 3 on days 2–3, 5 from day 4.

### Week 1 — the first days

| Day | Name | Weather | Waves | New zombie | Opens | Reward |
|---|---|---|---|---|---|---|
| 1 | Monday morning | clear | 3 | Walker | the stone, Chalk Thrower | — |
| 2 | Hold the doors | clear | 3 | — | repairs, post level 2 | the Upgrades board |
| 3 | Late for school | clear | 4 | Runner | Desk Wall | — |
| 4 | The whole yard | clear | 4 | — | Chemistry teacher | — |
| 5 | **Boss: The Strongman** | clear | 4 | — | — | Water Balloon Catapult |
| 6 | Buckets | clear | 5 | Bucket-head | — | — |
| 7 | **Special: Delivery day** | clear | 5 | — | — | Craft teacher |

### Week 2 — the rainy week

| Day | Name | Weather | Waves | New zombie | Opens | Reward |
|---|---|---|---|---|---|---|
| 8 | The first rain | rain | 5 | Jumper | Soapy Floor, post level 3 | — |
| 9 | Road works | clear | 5 | Sign-bearer | — | — |
| 10 | **Boss: The School Bus** | clear | 5 | — | — | PE teacher |
| 11 | Two for one | rain | 5 | Piggyback | Ball Launcher | — |
| 12 | Heavy steps | clear | 6 | Big Guy | — | — |
| 13 | Library day | rain | 6 | — | Book Tower | — |
| 14 | **Special: Slingshot day** | clear | 6 | — | — | Cook |

### Week 3 — the long nights

| Day | Name | Weather | Waves | New zombie | Opens | Reward |
|---|---|---|---|---|---|---|
| 15 | **Boss: The Rock Star** | clear, dusk | 6 | — | the pick of 3 teachers | the masteries |
| 16 | Lights out | night | 6 | — | Static Generator, the pick of 6 posts | — |
| 17 | Up in the air | clear | 6 | Balloon zombie | — | — |
| 18 | Rubber suits | rain | 7 | Rubber suit | School Band | — |
| 19 | Louder! | night | 7 | Shouter | — | — |
| 20 | **Boss: The Digger** | clear | 7 | — | — | Physics teacher |
| 21 | **Special: Blackout** | night | 7 | — | — | Drone Pad |

### Week 4 — the last week

| Day | Name | Weather | Waves | New zombie | Opens | Reward |
|---|---|---|---|---|---|---|
| 22 | Match day | clear | 7 | Football player | — | — |
| 23 | Shopping trip | rain | 7 | Cart pusher | — | — |
| 24 | Science fair | night, rain | 8 | — | Foam Volcano | — |
| 25 | **Boss: The Circus** | clear | 8 | — | — | Head teacher |
| 26 | Rush hour | clear | 8 | — | — | — |
| 27 | Iron day | rain | 8 | — | — | — |
| 28 | **Special: The last supplies** | clear | 8 | — | — | — |

### The last two days

| Day | Name | Weather | Waves | Notes |
|---|---|---|---|---|
| 29 | The longest night | night, rain | 8 | Every kind of zombie; the Strongman twice and the School Bus come back |
| 30 | **Boss: The Mayor's parade** | night, then dawn | 10 | The whole town; the vaccine arrives in the last wave; the ending |

Day 26 is many fast zombies in short waves (Runners, Football players, Shouters); day 27 is armour (Bucket-heads, Sign-bearers, Cart pushers, Rubber suits).

### The special days

- **Day 7 · Delivery day.** Parents throw boxes over the fence: post cards come on a belt, five at the start and then one every 6 s, six at most waiting. Building from the belt is free; the bottom bar has no prices. Parts still drop (a quarter of the usual), for upgrades and repairs.
- **Day 14 · Slingshot day.** No new posts: a few walls and soapy floors stand ready. Everybody gets the same slingshot (12), the hero reloads twice as fast and hits four times as hard (48; the other hero upgrades work); zombies drop nothing; the teachers' cooldowns are halved. The bar has no cards: the slingshot lies in their place, and the hint about the held finger comes with the first zombie.
- **Day 21 · Blackout.** Night with the school's light off: only posts, the lamps and five free **lantern** cards (a lantern lights 2 cells around it) show the yard.
- **Day 28 · The last supplies.** 1 500 parts for the whole day in three boxes: 700 at the start, 400 after wave 3 and 400 after wave 6 (`supplies` in `data/days.js`; before the share of the level and the upgrades: a fifth more on Easy, 25 or 75 more at the start with Pocket money and the Class fund); zombies drop nothing and cleared waves pay nothing (a wave that is called early still pays, and a door that slams, too). The boxes are announced, so the whole day can be planned before it starts: until the start a sheet on the right shows who comes in each wave and after which one a box comes, and how many parts are in it. At the counter stands how many boxes are still to come, and its bar shows what is left of the last box. A box flies over the fence with a sound, bursts and its parts fly to the counter.

## Stars and upgrades

- **Stars for a day:** three when no zombie got into the school, two when more than half of the lives are left, one for surviving. The best result of each day is kept for each difficulty; the stars to spend are the best of each day on any difficulty: 90 in all.
- **The Upgrades board** opens after day 2. Stars buy upgrades of the hero (17 stars in all, [The hero](#the-hero)), the teachers (30, [Teachers](#teachers)) and the school (43, below): 90 in all, the same as the stars of the campaign. **Take all stars back** is free, so no choice is wrong.

| School upgrade | Gives | Stars |
|---|---|---|
| **Planks** | barricades 200 → 350 health | 3 |
| **Lockers** (needs Planks) | 350 → 550 | 5 |
| **Steel shutters** (needs Lockers) | 550 → 800 | 7 |
| **Safe room** | one more life | 3 |
| **Second safe room** (needs Safe room) | one more life | 5 |
| **Pocket money** | 25 more parts at the start of a day | 2 |
| **Class fund** (needs Pocket money) | 50 more | 4 |
| **Workshop** | repairs cost 30 % less | 3 |
| **Receipts** | selling a post returns everything | 2 |
| **Early bell** | **Next wave now** pays 50 % more | 2 |
| **The caretaker's mop** | once a day the first zombie that gets in is swept out and no life is lost | 4 |
| **Yard lamps** | at night the school's light reaches 6 columns | 3 |

## Difficulty

| | Easy | Medium | Hard |
|---|---|---|---|
| Zombies' health | × 1 | × 1 | × 1.3 |
| Zombies in a wave | × 0.85 | × 1 | × 1.12 |
| Lives | 10 | 7 | 5 |
| Starting parts | × 1.2 | × 1 | × 0.9 |
| Parts when the door is slammed | × 2 | × 1 | × 1 |
| A stumble lasts | 1.5 s | 1.0 s | 0.8 s |
| Barricades repaired for free in a break | by 30 % | by 10 % | no |
| Zombies for any lane walk in packs of | 3 | 1; 2–7 on nearly every day from day 4 | 1 |
| The first wave | waits for **Start the day** | waits | starts after 30 s |

Every day has its own health of the zombies on top of that (`tough` in `data/days.js`, and `easy`, `hard` for these two levels). **Easy is easier than Medium in every number a player can see:** no zombie and no boss has more health, no wave has more of them, there are never fewer parts (`tools/sim-check.js` checks all 30 days). Its moments of danger come only from how the waves walk: `pack` of them one behind the other in one lane (`DIFFICULTY`, or `pack` of a day).

Picked on the start screen and on the results screen (pre-selected), remembered as `schoolDefence.difficulty` (Easy on the first visit). One campaign for all three: a day can be played on any level, the calendar shows the hardest one it was won on.

## Controls

The split-screen joystick scheme of `docs/mobile.md` does not fit: nothing is steered, everything is a tap on a place.

- **Touch:** a tap on a zombie — the stone (hold to keep throwing, up to `HOLD_REACH` 2.5 cells from the finger). A tap on a post card, then on a cell — build; or drag the card to the cell. The card stays picked for the next cell as long as it can be paid. With a card picked a tap on a zombie is still a stone, and the first stone after a build puts the card back. A tap on a post — its card. A tap on a barricade — repair. A tap on a teacher, then on a place — the ability. On a post the finger means the post, unless it is right on a zombie of the same lane, or low in the cell, on a head of the lane below; on a floor (soap, sand) it means the zombie. No tap is without an answer: on a free cell with nothing picked the cards that can be paid jump, anywhere else a ring shows where the finger was. Every finger counts on its own: one may hold on to the zombies while another builds. The second tap on Sell counts after 0.35 s, so that a double tap sells nothing. Start / Next day / Try again ask for fullscreen on coarse-pointer devices.
- **Mouse:** the same with the left button; the right button or Esc cancels a picked card or ability and closes a card.
- **Keys:** `1`–`6` pick a post card, `Q` `W` `E` a teacher, `U` upgrades the post whose card is open, `N` calls the next wave, `F` changes the speed, `P` or Esc pauses. Space and Enter press the default button of a dialog and never spend parts or stars. Keys go by their place (`KeyQ`…), so a Russian layout works.
- The mouse cursor hides in fullscreen while it is still (`core/cursor.js`). A new deploy reloads the page only on the start screen and the calendar (`update.js`).

## Hints

One short hint for each new thing, shown once in every new campaign and queued, never over a dialog: day 1 "Tap a zombie: {name} throws a stone", "Pick the Chalk Thrower, then tap the yard"; day 2 "Tap the wrench: the barricade is repaired", "Tap a post to make it stronger"; the first break ("Ready? Call the wave for more parts"); holding the finger; the Desk Wall against runners (day 3); the first teacher (day 4); the Strongman's dumbbell (day 5); a desk before a boss that has passed the middle of the yard with nothing in its way (from day 5, not for the Digger); the belt (day 7); the sign (from day 6); the Slingshot day; then one line for each new post, zombie, teacher and boss of days 15–30, the eyes in the dark and the light of a post (day 16), the masteries, the lanterns (21), the next boxes of supplies (28) and the doses of the town (30; it goes away after half of them). An arrow points at the zombie, the cell, the post or the barricade, or the card in the bar jumps. Who does the thing unasked never sees its hint; the hint goes away as soon as it is done. The box stands in the free middle of the bar, or in the strip when the bar is full, never over the yard; a tap on it puts it away. The list: `ui/hints.js`. The hints can be switched off on the start screen.

What a hint taught can be forgotten: a teacher who is ready while a zombie is at a weak barricade, or a card while parts for three posts have lain there for 20 s, jumps again without a word (it stands in a yellow ring for who wants no motion), at most once in 30 s (no card on days 7, 14 and 28).

## Saved in the browser

- `schoolDefence.progress.v1` — whether the hero was picked (`named`), the cartoons seen, the stars of each day for each difficulty, the upgrades bought, the hero's look and name, the hints seen, the loadout.
- `schoolDefence.difficulty`, `schoolDefence.sound`, `schoolDefence.lang`, `schoolDefence.speed`.
- `schoolDefence.jokes` — the lines of the zombies, the pause, loss and loading lines and the awards shown lately, so that they do not repeat.
- A day in play is not saved. No cloud save.

## Languages

English (default), Russian and Swedish: every text goes through `tr()` (`core/i18n.js`), the translations live in `data/lang-ru.js` / `data/lang-sv.js`. Texts passed to `tr()` through a variable: the names and descriptions in `data/posts.js`, `data/zombies.js`, `data/teachers.js`, `data/upgrades.js`, the days' names and radio lines in `data/days.js`. The hero's name is the player's own text and is put into the lines as a placeholder.

## Sound

Synthesized with Web Audio (`core/audio.js`, played only by `ui/sounds.js`): the stone's whoosh and knock (four variants each, never the same twice in a row, quieter in a hail of stones: a day has up to 300), chalk, the balloon's splash, the zap, a book's thud, the band's notes, a zombie's "uuh" and its yawn when knocked out, banging on wood, a barricade in danger creaking, a barricade breaking, the hammer of a repair, parts clinking, the wave horn, a boss's own sound (the bus horn, the guitar chord, the drum roll and the cannon), the drum of a move that is coming, the siren of a boss at the door, the magnet, the net, the cola geyser, a cough, the dawn, the helicopter, a dose, the school bell, the day won and lost. Sound On / Off on the start screen and in the pause dialog (`schoolDefence.sound`), through one master gain.

## Cheats (keyboard only, Shift + digit, for testing)

Each shows a banner and marks the day as cheated (no stars saved, the next day not opened):

- `Shift+1` — the day is won, `Shift+2` — the day is lost
- `Shift+3` — 500 parts
- `Shift+4` — the next wave now, without the bonus
- `Shift+5` — every zombie on the field is knocked out
- `Shift+6` — barricades and lives full
- `Shift+7` — every teacher ready
- `Shift+8` — the last wave (the boss) now
- `Shift+9` — every day, post and teacher open, until the page is reloaded (not saved)
- `Shift+0` — 10 more stars, until the page is reloaded (not saved)

## Testing

- **The rules run without a screen** (`sim/` does not draw): `tools/day-bot.js` plays a day in Node with a policy and prints the result — *nothing* (must lose every day from day 2), *simple* (the cheapest shooters, lane by lane), *good* (never blinks), *child* (eight years old: chalk, few stones; for Easy) and *human* (a child of ten who likes the game: slower, forgets, misses, picks at random; the days are tuned for this one). Run for all 30 days after every change to the numbers; the goals and the table are in [docs/balance.md](docs/balance.md). `tools/sim-check.js` checks every rule on small scenes and plays every day.
- **The look:** `tools/art-sheet.html` (opened from `file://`) draws every figure in every act and level and a battle frame; `node --experimental-websocket tools/cdp.js school-defence/tools/art-shots.js <out-dir>` takes the pictures, checks that no figure throws or changes the context and measures 40 zombies and 25 posts. Run after every change in `art/`.
- **The screens** are looked at on states set by hand, `tools/fixtures.js` (it also has small stand-ins for the rules, the art and the render; a real file replaces its stand-in): `tools/ui-shots.js` takes every screen at four sizes, `tools/overlap-check.js` finds cut texts, overlaps, small tap targets and anything said that hides a button or a lane with a zombie on it, in three languages and plays the way from the start screen to a first post by real taps (0 problems expected; run it after every change of a screen or a text), `tools/sound-check.js` measures every sound, `node tools/names-check.js` counts the funny names. **The jokes:** `node tools/jokes-check.js` checks the pools, lengths, forbidden words, word forms and every award (`--list ru` prints all the lines for a reader), `tools/bubbles-check.js` the places and the clock of the bubbles in the browser. In the console of such a page: `Fixtures.open('battle-boss')`.
- **The cartoons:** `node --experimental-websocket tools/cdp.js school-defence/tools/cartoon-shots.js <out-dir> --limit 500` puts a frame every 1.5 s of both films into contact sheets (English 873 × 393 and 1366 × 768, Russian and Swedish 740 × 360), checks the line of text and the Skip button and plays the way of a new player by real taps (0 problems expected). `FILMS=intro SCENES=fair STEP=0.4 COLS=3` is a close look at a scene, `WIPES=1` the ways from scene to scene, `PERF=1` the time of a frame.
- **The game in the hand:** `tools/play-check.js` plays day 1 to a win by real taps, on a phone and with the mouse and the keys, and tries what a finger can get wrong (a dragged card, a second finger, a double tap on Sell, the page hidden); it loses day 4 on Hard without a post, and it plays days 16, 21, 25 and 30 to a win at × 16 with the bot of `tools/bot-players.js` in the page (`tools/page-bot.js`), up to the ending. First it checks the hand on a yard it sets up, at three sizes: taps on the zombies at whole, damaged and broken barricades of every lane, the repair buttons, the picked card, the empty taps; all the time it watches that no banner, hint or refusal hides an open lane with a zombie on it (`PART=hand`, `boss`, `more`, `cure`, `early` or `late` runs one part, `SIZE=873` one size of the middle three). The part `boss` taps 27 places of every boss's drawn body, alone and among posts, the Mayor's balloons, and with a card picked the cells beside a boss (a cell that is marked as free builds, one he covers is not marked and a tap there is a stone); `more` looks at what is said at the door and after the loss, and how long the strip is covered; `cure` ends day 30 with taps on the middle of the Mayor and then on the crowd, looks how long the cured town is seen, and checks the boxes of day 28 and the two halves of a broken barricade. `tools/day-shots.js` takes three pictures of any of the days 15–30 the same way (`DAYS=16,29`). `tools/speed-check.js` measures a frame with 25 posts and 40 / 60 / 70 zombies, by day, in the rain and in a night with rain, at pixel ratio 2 and the memory of the kept frames (goals: under 6 ms at 40 on the computer, under 60 MB on a phone). Both are steps files for `tools/cdp.js`; run them after a change in `render/`, `ui/field.js` or `game.js`.
- In the browser (`tools/cdp.js`): `startDay(n, difficulty)` starts a day; `Shift+9` opens everything.

## Files

```
school-defence/
├── SPEC.md, SPEC_RU.md
├── index.html          markup only, versioned <link>/<script> tags
├── styles.css
├── constants.js        tuning: the field, the hero, parts, barricades, lives, waves, weather, difficulty
├── game.js             main loop and the flow (start, calendar, briefing, day, pause, results, cheats)
├── data/
│   ├── posts.js        the posts: prices, levels, masteries, texts
│   ├── zombies.js      the zombies and the bosses
│   ├── teachers.js     the teachers' abilities
│   ├── upgrades.js     the Upgrades board
│   ├── names.js        funny random names of the hero, by language
│   ├── jokes.js        bubbles, teachers' lines, awards (and when each is given), pause lines, teacher's notes
│   ├── days.js         the 30 days: lanes, weather, start parts, waves, what opens, the radio lines
│   ├── cartoons.js     the scenes of the intro and the ending (the format is in its head)
│   └── lang-ru.js, lang-sv.js
├── core/               i18n, utils (math, seeded random), events (the bus), audio, input, storage,
│                       cursor, icons
├── sim/
│   ├── state.js        the shared state of a day
│   ├── day.js          waves, breaks, winning and losing, stars
│   ├── zombies.js      walking, banging, the special moves of each kind
│   ├── zombies-late.js the kinds of days 17–23
│   ├── bosses.js       a boss's warning and its cancelling, the Strongman, the School Bus
│   ├── bosses-late.js  the Rock Star, the Digger, the Circus and its artists, the Mayor and the dawn
│   ├── posts.js        building, levels, targets, shots
│   ├── posts-late.js   the posts of days 16–24, what the masteries do
│   ├── hero.js         the stone, the stumble, what it interrupts
│   ├── teachers.js     the abilities and their cooldowns
│   ├── school.js       barricades, repairs, lives
│   ├── weather.js      rain, puddles, light at night
│   └── progress.js     stars, upgrades, what is open
├── art/                pure drawing, the style and how to add a figure: the head of style.js
│   ├── style.js        the palette, the ink outline, the shading, the shared pieces (Art.kit)
│   ├── body.js         legs, arms, steps: every figure on two legs
│   ├── yard.js, school.js      the yard, the gate, the street; the school, its roof, the barricades
│   ├── people.js, teachers-late.js      the pupils, the hero, the teachers
│   ├── posts.js, posts-mastery.js, posts-late.js, posts-drone.js      the posts at their levels, their masteries
│   ├── zombie-face.js, zombies.js, zombies-late.js, zombie-moves.js      faces and what circles over them; looks and states; moves and gags
│   ├── bosses.js, boss-rockstar.js, boss-digger.js, boss-circus.js, boss-mayor.js      the six bosses
│   ├── shots.js, shots-late.js      what flies and lies on the ground
│   ├── weather.js, finale.js      rain, night, eyes in the dark, dawn; the helicopter, the medal
│   ├── icons.js        the pictures of the interface
│   ├── sprites.js      Art.fast: the crowd drawn from kept frames
│   └── scenes.js, scenes-props.js, scenes-back.js      the cartoons: the cast in poses of a film; the things; the backgrounds
├── render/             bodies (the outline of the big ones for the finger), view (where a cell lies, what is under a finger, the order of a frame, the kept frames),
│                       crowd (posts, zombies, shots), marks (building, areas, aim, arrows, the worst lane), danger (which lane breaks next), light (rain, night),
│                       effects (dust, stars, flying parts, shake), shows (the entrances of the bosses, slow
│                       motion, the helicopter), backdrop (the yard behind the start screen)
├── ui/                 dom (helpers, makeScreen, moving figures), start (with the hero's pick and How to play),
│                       calendar, briefing, results (with the pause), upgrades, cards; hud (with the repair
│                       buttons), bar, postcard, field (taps on the yard), notify (banners, refusals, the box of a hint), hints (which one
│                       and when), advice (what stops a zombie, among what is open; who got in on a lost day), sounds,
│                       bubbles (what a zombie mumbles and a teacher says), cartoon (the player of the two cartoons)
├── docs/balance.md     the goals of the balance, the bot's table, what each knob does
├── tools/              sim-load.js (the logic in Node), bot-players.js, day-bot.js, sim-check.js with
│                       sim-scenes.js and sim-scenes-late.js, texts-check.js, run-order.sh (all checks),
│                       play-check.js with page-bot.js, crowd-check.js (can a crowd be read), day-shots.js, speed-check.js, advice-check.js, fixtures.js, ui-shots.js, overlap-check.js, sound-check.js, names-check.js,
│                       jokes-check.js, bubbles-check.js, cartoon-shots.js, art-sheet.html / .js / .css, art-shots.js, showcase-slides.js
└── READMEs, icons, manifest.webmanifest, sw.js, update.js, screenshot.png, docs/showcase.gif
```

## Build order

Built in sessions by agents, in [spec/plan.md](spec/plan.md).

## Later, not in the first version

An endless mode after day 30 (day 31, 32… with random waves and a record), a cloud save.

## Settled questions (the owner, 2026-12-29)

1. **The tone:** zombies are knocked out (stunned) and cured at the end, never killed.
2. **The field:** five straight lanes on a grid.
3. **The hero:** a boy or a girl, the player picks.
4. **The length:** 30 days of 3–6 minutes, about 2.5–3 hours for the campaign with the lost days.
5. **Languages:** English, Russian and Swedish from the first version.
