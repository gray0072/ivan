# Dev Life — the screens and the graphics

Part of [SPEC.md](../SPEC.md). The look, the main scene, the HUD, the tabs, the cards, the birthday report, the Memoir, the phone layout.

## Look and style

- **2D, cozy, flat vector with soft shading** — a warm "lo-fi study" mood: muted colours, warm lamp light at night, the cool glow of the monitor, gentle animations. Everything is drawn procedurally in Canvas 2D and cached as sprites (no image files), like the other games of this repo; the icons through the Icons engine (`docs/icons.md`).
- **One palette per time of day** (morning, day, evening, night) blended by the clock; **seasons** in the window (snow, rain, autumn leaves, summer green); the **era** in the city outside (a few cranes in 2010, new towers and a tram later, flying delivery drones and solar roofs in the *forecast* years).
- **The hero** is a simple puppet (head, hair, body, arms, legs) with a few poses per activity and smooth tweening between them; it **ages** (hair greys from 40, a beard option, the face a little rounder or thinner), **follows the weight** (the waist and the face), wears **glasses** once bought, changes **clothes by era and occasion** (a student hoodie, office shirt, home sweatpants in 2020, a suit at the wedding).
- **Readable at a glance:** every effect pops above the hero as a small icon with + / − (💰 +, ⚡ −, ✨ +), so the player sees what the hour does without reading.
- **Satisfying moments:** the salary's coins falling into the jar on payday, a skill's level-up ring, the first boot's glow, the box arriving, a new item placed on the desk with a little bounce, the birthday candles.

## The main screen

```
┌──────────────────────────────────────────────────────────────────────┐
│ Mon 14 Mar 2016 · 21:40   ⏸ ▶ ▶▶ ▶▶▶ ⏭   Alex, 23 · Junior dev  🪙 48 200 ▲ │
├──────┬───────────────────────────────────────────────────────────────┤
│ ⚡ ███ │                                                               │
│ 😴 ██░ │            THE HOME (cut-away, side view)                     │
│ 💪 ██░ │   ┌────────────┬──────────────┬─────────────┐                 │
│ ❤️ ███ │   │  bedroom   │   the desk    │  kitchen    │   window: city  │
│ 🪑 █░░ │   │            │  hero coding  │             │   night, rain   │
│ 😊 ███ │   └────────────┴──────────────┴─────────────┘                 │
│ 🧘 ██░ │                                                               │
│ ✨ ██░ │   now: 📚 Learning · Backend · until 22:30                     │
│ 🤝 █░░ │                                                               │
│ 💞 ███ │   [ Life feed: Salary +26 400 · Backend 5 → 6 · Max's birthday… ]│
├──────┴───────────────────────────────────────────────────────────────┤
│  🗓️ Day   💼 Career   📚 Learn   🛒 Purchases   🏠 Life   💰 Money   🎯 Goals │
└──────────────────────────────────────────────────────────────────────┘
```

- **The top bar:** the date and the clock, the speeds, the hero's name, age and title, the money with the coin 🪙 as a plain number with no currency sign (SPEC "Settings › Money") and the month's trend (▲ saving / ▼ spending more than earning), the **📖** Dictionary. Tapping the money opens 💰.
- **The meters' column:** icon, bar, arrow; the flame of burnout risk when it is high; tapping a meter opens its "why" sheet (the causes listed, the biggest first, with a quick fix button where one exists; a meter left low has a line under its value with its step — *⚠️ 2 of 3 warnings ignored — next: the optician's warning*, *⏳ A time apart: about 3 weeks left* — [life.md › When a warning is ignored](life.md#when-a-warning-is-ignored)).
- **The scene:** the home's rooms in a cut-away (one room in the dorm, up to a two-storey house), the hero in the room of the current activity, the partner, the kids and the cat doing their own things. When the hero is out, a **vignette** replaces the home: the lecture hall, the exam room, the campus café and the IT club in the student years, the office (open space, a meeting room, the hero's desk there), the gym, the park run, a café with friends, the conference hall, the kindergarten gate, a train for the commute — small looping scenes.
- **A trip away** (a vacation by the sea or at a cabin, [life.md › The routine › Special days](life.md#the-routine)): the sim sets `S.now` `'out'` with the trip's vignette for every hour of it, so the hero walks out of the door at its start and the picture stays until the last day (`render/vignettes-trips.js`): **by the sea** — the sea to the horizon with the sun by the hour (east on the right in the morning, a road of light at sunset) or the moon and the stars, the sand, two loungers under an umbrella, a sandcastle, a little beach café with a string of bulbs, a white cottage; **at a cabin** — a red wooden cabin with white corners by a pine forest, a lake with a jetty and a rowing boat, the forest across the water, snow and ice in winter. The pose by the hour's activity: rest — reading on a lounger / fishing from the jetty (through the ice in winter); sport — swimming (a walk along the shore in winter); family — the sandcastle with the kids, or a walk for two; friends and meals — the café's table / the picnic table; awake at night — a bonfire on the sand / the campfire, on a bench; sleep — the place empty under the moon. The partner comes along once living together, the kids under 18 at their real ages (the younger ones asleep at night); every seated person has a seat drawn. A stay at home keeps the home. `tools/trip-shots.js` draws them all at day, evening and night.
- **The garage's picture** (`render/garage.js`, the 🏠 tab's 🚗 Garage view, 190 px high, 160 on a phone upright): the street side of the home at the hour's light and the season — the block of flats with the kerb, the terraced house in its row, the house and the big house with their garage doors and the drive — the cars owned drawn by `art/cars.js` (each class its own shape and paint; a used one faded with a dent), a carport, a charger and wall lamps as the cars get better, and without a car the bus stop, the bike's rack or the zebra crossing; the night darkens it but the windows, the street lamp and the lamps. The scene's houses show the first car in their garage. `tools/garage-shots.js` draws every case at day, evening and night and the views on a desktop and a phone.
- **Tapping the desk** zooms into the **desk close-up**: the PC with its side panel (RGB if bought), the monitors showing scrolling code in the language of the era and the skill being used, the items on the desk; buttons into 🛒.
- **Every home is furnished** (art/rooms.js: the dorm, the shared flat — a bookcase, the bed under a string of lights, the hero's own workplace from S.desk under the window, a backpack; the hall's note on the flatmate's door; the kitchen's pizza boxes and the bottles under the table; Max's shelf and laundry — and art/homes.js: the rented room, the studio, the rented and own flats of 2, 3, 4 and 5 rooms, the house, the parents' flat — and art/houses.js: the terraced house and the big house with a big garden, built from their rooms by one builder); `node --experimental-websocket tools/cdp.js dev-life/tools/homes-sheet.js <out-dir> --all` draws every home of `data/homes.js` at day, evening and night to look at.
- **The screens glow over the room's light** (drawn after it), but someone standing or walking past a desk is in front of its screen: the glow leaves their figure out, so a monitor never covers a person passing by.
- **The "now" line** says what the hero does and until when; tapping it opens 🗓️ Day. On a vacation it starts with where (*🏖️ By the sea ·*, *🌲 At a cabin ·*, *🏡 Days off at home ·*; `S.now.trip`).
- **The Life feed** — the last three lines under the scene, the whole timeline in 🏠 Life. An answered card says its answer ("Where are the keys? — autopilot: Search every pocket again"), so a small card that never paused the game is understood.

## The tabs

| Tab | Holds |
|---|---|
| 🗓️ **Day** | The routine (the ring or the sliders), Weekday / Weekend, the presets, the activities' choices (*Learning: which skills* — the skills in focus to tick, the same as 📚's, with the skill learned now and why under it; sport kind, hobby kind, side-project kind), the weekly arrows and money per month, special days (vacation planner) |
| 🎓 **University** (while studying, in place of 💼; beside 💼 for the evening study and a part-time master's) | The semester's subjects, attendance, the next exams and their chances, the average grade, the stipend now and after the session, *Work while you study* (the student jobs with their hours, pay and the study hours they take, internship offers, the part-time junior job), clubs, projects, the thesis, *If you leave now* (the job search's outlook) and *Drop out* ([university.md › The 🎓 tab](university.md#the--tab)) |
| 💼 **Career** | The current job card (with *Paid vacation* and *Sick pay*; a freelancer's month after the own insurance and pension), performance and the next review, *Ask for a raise*, *Plan time off* (the *Time off* card), *Quit* with *If you quit: what next* (the job search, freelance at its rate, the study, how long the money lasts); **Open to offers** switch; *Study* (back to the university after dropping out, a master's after the bachelor's); the Offers view: Open to offers and the filter of new offers, the offers waiting and the comparison, *Filtered out* with the reasons, *Jobs to grow into* (the month's vacancies, what is missing, Apply), *Pay and skills by level* ([career.md › The 💼 Offers view](career.md#the--offers-view)); the profile (CV); the 📈 Market chart |
| 📚 **Learn** | *Learning now*: the skills in focus, the skill learned now and why (the lowest of the focus), the hours and the speed; the skills with levels, XP bars and rust marks, a tap putting one in focus (✓) or taking it out — none picked means all, up to level 5 ([career.md › Learning](career.md#learning)); methods and courses to buy (one way for all); *Study* (the same card as 💼's); what the learning speed is limited by |
| 🛒 **Purchases** | The machines and their bars, Upgrade, Build new, the shop, the assembly box waiting, the desk items, the workplace score, the 📘 Hardware Codex |
| 🏠 **Life** | Six views: **Home** — the home and moving (each home open compared with the one now, ▲ better / ▼ worse, a house's upkeep in parts, [life.md › Home](life.md#home)), the homes owned and not lived in with *Rent it out* / *Stop renting* / *Ask the tenant to leave* (the rent, what the tax and the upkeep take, what is left after its costs) and *Sell*, food, the helpers (the car's row opens the Garage); **🚗 Garage** — the garage's picture, the way to work now, one first car and later the cars by class with their upkeep, seats and value, *Sell* / *Swap for* / a second car ([life.md › The garage](life.md#the-garage)); **People** (partner, kids, friends, parents, the pet) with their meters and the next events, *🧸 How they grow, and their costs* opening the Kids view; **🧸 Kids** (its button once there is a child or one on the way; `ui/kids.js`, [life.md › Kids](life.md#kids)) — what the kids cost a month line by line and the child benefit; a card per child at home with a small portrait (the kid puppet at their age, `art/people.js`), the age and where they are by day, the bond, 📖 Learning and 🌱 Wellbeing in plain words with a trend arrow and where each heads and why, from 10 where Learning would take them at 19, the choices open at their age (who looks after them by day, the school, a tutor, a club) as rows with the cost a month and ▲▼ chips of what each changes against the choice now (📖, 🌱, the chores, the money), *Choose* / *✓ Chosen*, and the month for that child; the grown-up ones (where they went, what they study, the help sent); **Health** (an illness, the back and the eyes, the burnout risk, and *Warnings*: every area of [When a warning is ignored](life.md#when-a-warning-is-ignored) not fine, its step and what comes next, a tap opening its meter's *Why?*); **Autopilot** (its rules, the nudges, the Life feed) |
| 💰 **Money** | The month's line, the charts, the accounts, the fixed costs (the kids' lines each by its name — kindergarten, a nanny, private school, tutors, clubs, the help at university — with a line on what each gives), the mortgage (what is left, the interest, the month, when it ends, the bank's letters, paying back early: one way, the effect of each step shown), the savings (Move money) and the index fund (what it is in plain words, worth, put in, gain or loss, the market this year and month by month, in and out with the same steps) — [life.md › Money](life.md#money) |
| 🎯 **Goals** | The three Life Dreams with progress, the chapter's three goals, the wheel of life now, the achievements, the 📷 Photo Album, the 🗞️ Tech History cards |

On a desktop a tab opens as a side panel and the scene keeps running beside it; on a phone it opens as a full sheet over the scene (the clock keeps running unless the player pauses).

## Cards

All decisions come as one kind of card: a drawing at the top, the title, two or three lines (a warning or a consequence of [When a warning is ignored](life.md#when-a-warning-is-ignored) adds its cause in a tinted line: *⚠️ Why now: Love low for 14 weeks · warnings ignored: 4.*), the choices as big buttons, under each choice its effects (meter icons with ▲▼, money, time, "?" with *likely* / *maybe* / *a long shot*). The comparison card for offers is the wide variant with two columns ([career.md › Offers](career.md#offers)). **Space**/**Enter** clicks the highlighted (first) choice only on cards where it is harmless (*OK*, *Later*); real choices need a click or a tap.

## The birthday report

On the hero's birthday the game pauses (unless *Auto-pause: None*) and shows the **short report**:

- the cake with the age's candles (blown with a tap), the year's **photo** (the scene's best moment of the year, drawn as a polaroid: the hero with the family, the new PC, the wedding, the conference stage — chosen from the year's biggest event), the title and the employer;
- **five lines:** the money (net worth and its change), the career (title, salary, best skill), the body (weight change, Fitness, illness days), the people (Love, Kids, Friends in words), the year's highlight;
- the **wheel of life** with last year's shape as a ghost outline, the Life Balance score;
- the Life Dreams' progress, one line each;
- buttons **Details**, **Continue**.

**Details** opens the yearly book:

- **The hours of the year** — a stacked bar and a pie: *2 140 h working, 410 h with the family, 120 h of sport…*, compared with the last year;
- **Charts by month** — money in and out (with what the kids took that year: clothes, kindergarten, school, tutors, clubs, the help at university), net worth, weight, each meter;
- **Career** — reviews, raises, offers seen and taken, skills gained and rusted;
- **Purchases** and what they did (the chair: Back & Eyes +18 since March);
- **Events** of the year as a list with the choices made;
- **Hints** — three gentle suggestions from the data ("Your back suffered most: a chair, or 30 min of sport, would help"; "You saved 22 % — the emergency fund is full, the rest could go to the index fund");
- **The tech news of the year** — the history cards seen, a little newspaper.

## The Memoir

After the 50th birthday party in 2042 (and on demand from 🎯 after it): a scrolling book of the life — a page per chapter with its photo, the goals, the years' highlights in short sentences generated from the year logs, the people, the PCs built (drawn in a row from the old laptop to the last build), the jobs, the final wheel of life, the **title** of the life (from the shape of the wheel and the biggest numbers) and the achievements. When the book closes, the life goes into the **Life Gallery**, where it can be reread, compared with other lives ("Your second life: more family, less money") and saved as a picture — see [saves.md › The Life Gallery](saves.md#the-life-gallery).

## The start screen

With a life running, the game opens on **Welcome back** over the paused scene ([saves.md › Coming back](saves.md#coming-back)). Otherwise: the game's name over a small looping scene (a desk at night, the city in the window); **Life Gallery** and **Import life** when there is something to show; **New life** → the hero's name, look, birthday, the family's background (*Generous*, *Modest*, *None* — the parents' help in the student years), and the start (only *CS freshman* until the first life reaches the 50th birthday; then the others); the three **Life Dreams**; the difficulty **Easy · Medium · Hard**; **Sound** On / Off; the language **EN · RU · SV**. The pause menu repeats difficulty, sound, music, auto-pause, while-away, new-word bubbles, simple mode and the language, plus **📖 Dictionary**, **Life Gallery**, **Save to Gallery** (from age 30), **Export life** and **New life** (with a confirmation).

## Plain words on every screen

Every screen follows [words.md](words.md): plain words first, the real terms underlined with a bubble, a **📖** button in the top bar for the Dictionary, every number with an arrow tappable for *Why?*. The meters' names are plain (*Energy*, *Rest*, *Back & Eyes*), each with a one-line description in its *Why?* sheet; job titles show a plain helper the first times (*Junior — a beginner programmer*).

## Phone and tablet

- **Landscape** (the main mode on phones): the meters' column narrows to icons with thin bars, the tabs at the bottom as icons, the sheets slide up over two thirds of the screen.
- **Portrait:** the scene on top (smaller, the rooms scroll sideways with a swipe), the meters as a two-row strip under it, the tabs at the bottom. Eight tabs (🎓 and 💼 both, while studying in the evenings or a part-time master's) are icons only there, as sideways (`.tabs.many`), so the bar fits a 390-px phone.
- **The scene's fit (as built, S6):** the home is drawn into the part of the screen the HUD leaves free (`Game.insets`, measured: a box wider than tall counts at the top or the bottom, a taller one at a side). Only a phone held upright shows it larger than the screen and pans after the hero; a phone sideways, a tablet and a desktop fit the whole home beside the meters, and pan only when that would draw it under 28 px a metre (a tab open on a tablet). A tablet held upright has the phone's meters' strip (one row) and its tabs open as a sheet over the lower half. Touch targets are at least 44 px, no text is under 11 px, nothing tappable sits in the notch's strips — `tools/device-check.js` checks all of it on nine screen sizes.
- **Touch:** big buttons and snap zones; the routine as sliders; the assembly with large magnetic targets; long-press for tooltips; no hover-only information.
- **Performance:** the scene renders at a capped frame rate when nothing moves (idle play on a phone must not drain the battery); at ▶▶▶ only the hero's pose, the clock and the numbers animate. As built (S6): paused or on the start screen the loop is *calm* — it wakes every 120 ms instead of every frame (`game.js`, a tap, a key or a speed wakes it at once) and the scene draws its breathing and weather at 4 fps, unless a walk, a fade, a pop-up or a swipe is going on; measured on a desktop: 60 → 8 wakes and 22 → 4 scene draws a second, the main thread 72 → 15 ms a second.

## Sounds

Through one master gain (the Sound rule of `AGENTS.md`): soft keyboard ticks while coding, a coffee machine, notification blips for cards, coins on payday, a level-up chime, a cork on the wedding, the cat's purr, rain in the window, the PC's first-boot beep; an optional generated lo-fi loop (a few chords and a soft beat, varied by time of day). Sound and Music are separate switches; both off means silence.
