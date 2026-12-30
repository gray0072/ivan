# The story and the missions

## The people (the radio)

| Id | Who | How they talk |
|---|---|---|
| `marta` | **Marta**, the head of the Seagull Post, a former stunt pilot | short, warm, dry jokes; trusts you more each chapter |
| `bolt` | **Bolt**, the mechanic, talks about the Swift as about a horse | excited, worries about the paint |
| `baron` | **Baron Puff**, balloon tycoon | pompous, loves himself in the third person, never cruel; lonely, which shows by chapter 4 |
| `kid` | **Nils**, 9, a radio amateur on Windmill Isle who listens to every flight | asks the questions the player has |

Radio lines are one short sentence (at most 90 characters in English), two lines in a row at most while flying. They carry the story and the hint; never a wall of text. Before a mission: a briefing of 2–3 sentences. After it: one closing line.

## The islands

`west` Windmill Isle (home, farms, soft hills), `central` Harbour (the town, the lighthouse), `south` Palm Bay (beaches, a lagoon), `east` Smoke Rock (the volcano), `north` Frost Cape (snow, high peaks, the canyon). Small islets between them. All in `data/world.js`.

## The missions

A mission is data (`data/missions-1.js`, `data/missions-2.js`): where it starts, the sky (`env`), a list of **steps** and two star goals. A step type is one file in `sim/steps/`.

| # | Title | The toy | Steps |
|---|---|---|---|
| **Chapter 1: The new pilot** | | | |
| 1 | First mail | flying | rings from Windmill Isle, land in Harbour. Teaches turn, climb, land one at a time |
| 2 | Balloons over the harbour | guns | the Baron's first balloons hang over the town: pop them; boost is explained; land |
| 3 | Parcels for the farms | dropping | fly low over three farm marks and drop parcels in the circles; land at home |
| **Chapter 2: The sky is for sale** | | | |
| 4 | The Baron's race | racing | rings through the canyon of Frost Cape against the Baron's champion in a red plane |
| 5 | Fire on Palm Bay | scooping | skim the lagoon to fill the tank, pour it on the fires before they spread |
| 6 | Mail thieves | a chase | drones carry off the mail bags: shoot each drone, catch its falling bag |
| **Chapter 3: Dark and fog** | | | |
| 7 | Night mail | hiding | at night, low between the searchlights of the Baron's tethered airships, land by the runway lights |
| 8 | Lost in the fog | searching | three boats in the fog: a beep and a needle get stronger as you come close; drop a raft to each |
| 9 | Medicine for Smoke Rock | dodging | the volcano erupts: ash, falling rocks, a time limit; land on the island and fly out with the patient |
| **Chapter 4: The Colossus** | | | |
| 10 | The slow balloon | escorting | the school's hot-air balloon crosses the islands; keep the drones off it |
| 11 | The Colossus | a boss | the Baron's giant airship: engines, then the confetti cannons, then the great banner; it changes its behaviour in each phase |
| 12 | The great storm | a rescue | lightning, wind; the damaged Colossus drifts to the volcano: hook four lines by flying close along it, tow it, land in the crosswind. The Baron joins the Post |

### Chapters 1 and 2 as built (`data/missions-1.js`, numbers in `constants.js`)

Times: the bot (an ideal pilot); a player needs 1.5–2.5 times as long. Stars: 1 for finishing, 1 for each goal.

| # | Flight | What makes it a toy | The two goals | Bot |
|---|---|---|---|---|
| 1 | 3 rings to turn, 4 to climb and dive, land. The last heart is never lost (`safe`) | the middle of a ring counts extra | land Good; 6 middles | 72 s |
| 2 | a line and a snake of balloons; a golden one with a motor flees at 84 m/s (boost); a spiral, a heart, a smile; land | a whole picture popped without a break is a *chain*; prizes inside (coins, boost, heart) | 3 chains; back in 200 s | 130 s |
| 3 | 4 circles on the farms, each smaller, then one on a moving ferry; land | the aim point on the ground; the bull's-eye is 0.35 of the circle; any number of parcels; the ring and the button are green when a parcel would hit (a ferry's way is counted in); a miss, or 45 s at one circle, makes it 18 % wider × the help (up to 1.8 ×, the bull's-eye stays); after 3 of them on Easy (6 on Medium, never on Hard) Bolt lets the parcels go himself | 3 bull's-eyes; no miss | 85 s |
| 4 | one round of Frost Cape, 24 rings, twice through the canyon; land | the red plane keeps near; its wake and the blue rings fill the boost; a ring flown past costs boost only | win at the first try; 14 middles | 140 s |
| 5 | 4 fires, water from the lagoon or the sea (any water; buoys show good places); land | one pass fills the tank for 3 pours; a good pour is one fire; a full-grown fire lights another (4 at most) | no new fire; at most 5 pours | 120 s |
| 6 | drones with bags: 1, 2, 3 (× `enemies`), each wave quicker, the first one crosses ahead 9 s after the start; land | they jump aside when followed; the bag falls on a parachute | every bag in the air; back in 220 s | 110 s |

**Nobody gets stuck:** a balloon group is enough at 75 %; the golden balloon tires after 30 s, a chased thief too; a lost race starts again by itself after 3.5 s and the red plane is a little slower each time (three times); after 240 s of fire it rains; a bag lost in the sea is held up by the Post's boat on a balloon.

**The race's balance** (the bot, metres ahead at the finish): full boost 394 / 199 / 63 (Easy / Medium / Hard); without any boost it wins on Easy at the second try, on Medium at the fourth, on Hard never.

**Stars of a careless pilot** (`node tools/bot.js --careless`): 15 of 18 on Easy, 12 on Medium, 4 on Hard, where half of his missions end in the workshop; the careful one gets 18.

**The thread for chapters 3 and 4:** the Baron's fireworks burn the palms and he is sorry (5); he reads other people's letters because nobody writes to him; one bag holds his own letter, addressed to "Anybody" (6).

### Chapters 3 and 4 as built (`data/missions-2.js`, numbers in `constants.js`)

| # | Flight | What makes it a toy | The two goals | Bot |
|---|---|---|---|---|
| 7 | 8 lanterns on the sea from Windmill Isle to Palm Bay, 6 tethered airships with lights; land by night | the lights of the first three end 45 m over the sea: fly under them; the last three hang low, their light touches the water: wait for the swing. Too long in the light is an alarm (7 s: the lights follow, drones come), never a fail. A lamp can be shot out, but no goal asks for it: hiding is the game | no alarm; in 140 s (× `time`): waiting for a light costs time | 100 s |
| 8 | 3 boats by their signal; land on Frost Cape | needle and beep; on Medium the needle trembles while the signal is weak, on Hard it is silent under 0.45; red flares over the fog; any number of rafts; the third boat is the Baron's yacht, going round in circles: drop ahead of it | each boat with the first raft; in 170 s | 95 s |
| 9 | Harbour to Smoke Rock in 115 s, back in 165 s (× `time`) | rocks fly to where the plane WILL be: any turn is enough, the red shadow shows the place; a rock that passes close gives points and boost; ash slows; Ada asks for a look into the crater, a detour against the clock | over the crater; one hit at most | 135 s |
| 10 | the school's balloon goes from Palm Bay to Harbour, 3 waves of drones (one side, two sides, a carrier); at the end the picture shows the Colossus behind the clouds | after each wave three rings round the balloon: a trick for the children mends it. With nothing to do the wind carries it three times faster. Without health it flies on with a half (as many times as `lives`) | 7 of the 9 rings; 8 tenths of its health left | 110 s |
| 11 | the Colossus circles over Harbour. 1: 4 engines, the hull stops the bullets; 2: 4 cannons (on the back, on both sides, under the tail), 2 open at a time (1 on Easy), always on the plane's side; for the last two the ship rises and falls; 3: 4 ropes under the belly, the ship is faster, rises and falls, drones; 4: it gives up, the banner sails down before everybody's eyes | glow, three volleys, 2.6 s of rest: open is when it can be hit. The top one shoots a ring (straight on is safe), the front ones a fan (turn), the one under the tail single balls. Balloons with a heart round the town; +2 health at each phase; after 75 s in a phase the guns hit twice as hard | 2 hits at most; 260 s | 190 s |
| 12 | `reach`, `hook` (150 s × `time` until the rocks), `tow` through 6 gates, `land` in the side wind | lightning strikes a marked circle on the plane's way after 1.9 s; the four loops in any order and direction, a loop draws the plane a little; the tow is heavy and sinks: boost; the help holds against half of the side wind | one hit at most; land Good | 125 s |

10 and 11 end in the air (`air: true`): the next thing is already on the horizon.

**The thread:** the Baron is awake at night (7), lost in the fog in circles and says "thank you" for the first time in years (8), his own drones do not listen to him (10), LOOK AT ME (11), alone on a big ship; the boy on the roof who waved to him once was Nils; his letter to "Anybody" has found somebody; tea (12).

**Fair play:** the bot steers clear of every rock, ball and bolt it can see and comes through 9, 11 and 12 on Hard with 0–4 hits. A drone shoots only from where the pilot can see it (Easy, Medium); one behind the plane overtakes it first.

**The way home** is never empty: the last `land` step of missions 3, 5 and 6 has `trail: n`, balloons on a bow from the plane to the approach gate, the last one golden; flown through or shot they pop. **Time run out less than 15 s after a crash** costs no second life (`LOST_TOGETHER_S`).

### Endless mail and free flight (`sim/endless.js`, `sim/free.js`, `data/feathers.js`)

- **Endless:** from airfield to airfield, never one of the last two. A letter gives the seconds of its leg: `(metres / 72 + 30) × time × 0.94^(leg − 1) × the letter's time`. At a landing at most 40 / 32 / 26 seconds (Easy / Medium / Hard) stay on the clock, each of the others is 4 points. Three chains of balloons on the way, the golden one after each gives 2 s. Drones from the third leg on; the sky goes on every two legs: morning, day, evening, night, storm (gusts, lightning). A crash costs 8 s, a landing gives a heart. Pay: `(200 + metres / 10)` × the letter's pay × 2 / 1.5 / 1 for Perfect / Good / Bumpy × (1 + 0.25 for each good landing in a row before it, up to 4); 150 points are a coin. Records: `Progress.data.records.endless[difficulty]`.
- **The choice of the letter** (`data/letters.js`): after each landing the world waits and two cards lie there, a calm letter and a daring one, to different airfields, each with its seconds and its points for a good landing. Calm: postcard, party invitation (twice the balloons), honey (× 1.25, more time). Daring: express (× 2, time × 0.62), glass vase (× 2.5 for a good landing, almost nothing for a bumpy one), secret (× 2, three more drones), storm (× 2.5, lightning). Only calm ones: a long run; only daring ones: a short run with the same or a better score; on Medium a wise mix is the best of both.
- **The mail of the day** (`sim/daily.js`): the date is the seed, the offers hang only on the date and the number of the letter; the plane has no upgrades. 3 letters: the stamp of the day and 30 coins, once a day, at that very landing: who has to stop then loses nothing; no row of days to break. The album is `Progress.data.daily = { stamps, best }`; a stamp's picture comes from its date (12 motifs × 5 colours). `tools/daily-check.js` checks all this.
- **Length of a run** (`node tools/endless-check.js`; the good bot / the careless one, mean seconds, calm letters): Easy 730 / 650, Medium 720 / 310, Hard 480 / 200; a player is somewhere between or under them.
- **Free flight:** 15 feathers, 25 coins each, saved at once; Nils tells a riddle about the nearest one every 75 s; the marker shows a feather only within 700 m. Any airfield may be landed on; the sky changes every 150 s.

Each mission takes 2–5 minutes. No two missions in a row ask for the same thing. A mission's new control is explained by the radio at the moment it is needed.

## Step types

A step is `{ type, ...its own fields, say: [[who, 'text'], …], at: { n: [[who, 'text']] }, hint: 'text', teach }`: `at[n]` is said after the n-th ring, parcel, group…; the hint names no key, `teach` tells the UI which control it is about ([code.md](code.md)). `node tools/data-check.js` checks every mission. `sim/steps/<type>.js` registers `Steps.<type> = { start(s, step), update(s, dt), nav(s), progress(s), clear(s) }`: `s` is the step's own state, `update` returns `true` when done, `'fail:<text>'` (the mission is lost) or `'again:<text>'` (time ran out: the step begins again and it costs a life; without lives the mission is lost); `nav` gives the point the marker shows; `progress` gives `{ text, params, n, of, timeLeft }` for the HUD; `respawn(s, step)` (optional) runs after a crash. All see [code.md](code.md).
