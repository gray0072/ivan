# Dev Life — SPEC

Developer/agent spec for the `dev-life` project. Repo-wide conventions live in the root `SPEC.md` and `AGENTS.md`; this file only describes this game. Keep it in sync with the code.

> **Status: built — the whole game is playable (sessions 1–6, [spec/plan.md › Progress](spec/plan.md#progress)); session 7 is the release.** Settled with the user: the name *Dev Life* (folder `dev-life`); the life starts on the **first day of university** (September 2010, age 18) with the stipend and the student life; **every word is understandable to a schoolkid** — plain words first, the real terms marked with bubbles and a Dictionary; **the phone can be switched off at any moment** and the life continues exactly there; **finished lives are kept in the Life Gallery**. The six open questions of the first draft are settled with the user too and listed at the end ("Settled questions"): **money in Swedish kronor magnitudes** shown as plain numbers with no currency sign, **real names of PC parts** (invented ones in the brands' style after 2026), **a four-year bachelor's with an optional two-year master's**, and the defaults for the hero, romance and *while away*.

## The spec's files

This file holds the game's core: the idea, the story, the loop, the time, the length, the goals, the settings, the files and the build order — read it in full before any change. The large parts by area live in `spec/`; **read the ones the task touches, in full, before changing anything there**.

| Working on… | Read |
|---|---|
| the university (chapter 1): classes, subjects, exams and retakes, the stipend, parents' help, student jobs, clubs, contests, the exchange semester, the internship, the thesis, dropping out | [spec/university.md](spec/university.md) — the student years |
| the meters, the day's routine and its sliders, food, sleep, sport, weight, illness, burnout, money, home, partner, kids, friends, the random events | [spec/life.md](spec/life.md) — the life simulation |
| skills, learning, the market's demand, jobs, offers and their comparison, interviews, reviews and promotions, freelance, side projects, a startup | [spec/career.md](spec/career.md) — the career |
| the computer, its parts, the shop, the assembly, the Hardware Codex, the desk and the workplace, laptops, the company's equipment | [spec/computer.md](spec/computer.md) — the computer and the workplace |
| the chapters, the history events by year, 2010 → 2040, the future after 2026 | [spec/timeline.md](spec/timeline.md) — the timeline |
| a screen, the HUD, the main scene and its drawings, the birthday report, the Memoir, the phone layout | [spec/screens.md](spec/screens.md) — the screens and the graphics |
| **any text the player sees** (writing or translating), a term, the bubbles, the 📖 Dictionary, the "Why?" explanations, `data/glossary.js` | [spec/words.md](spec/words.md) — plain words and hints |
| the autosave, the slots, coming back, two tabs, export / import, the save's versions and size, the Life Gallery | [spec/saves.md](spec/saves.md) — saves and the Life Gallery |
| the Google sign-in, the sync between devices, the merge, `core/cloud.js`, `sim/cloudsave.js`, `supabase/` | [spec/cloud-save.md](spec/cloud-save.md) — the cloud save |
| **starting a session**, the tracks run in parallel, who owns which file, the merge and its checks | [spec/plan.md](spec/plan.md) — the work plan, session by session; `spec/contracts.md` (written in session 1) — what the tracks share |

## Idea

A calm **idle life strategy** about a programmer's life from **2010 to 2042**: from a first-year student with a hand-me-down laptop and a stipend to a 50-year-old with a career, a family, a home and a desk they built themselves. Time flows on its own at a chosen speed; the player decides **how the hero spends the day** (sliders of a 24-hour routine), **what to learn**, **which job to take**, **what to buy and what to save**, **which invitations to accept** — and watches how every choice moves the hero's meters, money and skills.

The heart of the game is **balance**. There is no single right life: a workaholic gets rich and lonely, a homebody is happy and stays junior, a saver has a cushion and an old chair that ruins the back. The game shows the price of every choice in plain arrows ▲▼ before it is made, so the player *understands* how a life works.

**It cannot be lost.** There is no game over, no death, no divorce, no bankruptcy. The worst that can happen is a slide: rusty skills, a tired body, fewer friends, a smaller salary — and every slide has a way back (see "Never lost" in [spec/life.md](spec/life.md)). **But neglect has consequences:** a meter left low for weeks brings hints, then a warning card with a cheap fix, then something that happens — an eye operation, a hospital stay, burnout, friends drifting away, a time apart from the partner — each with its reason, its cost and a way back ([spec/life.md › When a warning is ignored](spec/life.md#when-a-warning-is-ignored)).

What makes it pull in a schoolkid **and** an adult:

- **A life you can watch.** A 2D cut-away home where the hero sleeps, codes at a glowing monitor, plays with the kids, runs in the park; the window shows the day, the night, the seasons and the city changing over 30 years; the hero ages, gains or loses weight, gets glasses. The room grows from a dorm corner to a home office.
- **Build your own computer — and learn it for real.** Every PC upgrade is a small drag-and-drop assembly: CPU into the socket, thermal paste, RAM in the right slots, the cables, the first boot. Each part comes with a short, honest card in the **Hardware Codex** (what it does, what its numbers mean, an analogy a child understands). A wrong part does not break anything — it just does not fit or does not boot, and the hint says why.
- **Real history of the trade.** The smartphone boom, the cloud, React and Docker, the crypto craze and its GPU prices, the pandemic and remote work, the chip shortage, ChatGPT in November 2022, the layoffs, the AI agents — each one changes the market, the prices and the hero's options. After 2026 the future is invented and labelled as such.
- **Offers to compare.** Job offers arrive while the hero is open to them; a side-by-side card compares money, hours, commute, stack, stress, growth, equipment and requirements with the current job ▲▼. Some need a skill or a strong PC; some give a laptop but pay less.
- **Little stories.** An old friend's birthday, a conference, a hackathon, a coffee on the keyboard, a hard disk dying without a backup, a cat walking on the keyboard during a call, a child's first word — small cards with two or three choices and their effects shown.
- **A birthday every year.** A short card with the cake, the year's photo, the wheel of life and three highlights; **Details** opens the charts, the hours of the year by activity, the money, the skills, the goals.
- **Words a kid understands.** The game talks plainly and teaches the real words of the trade on the way: every term (*stipend*, *junior*, *mortgage*, *RAM*, *burnout*) is underlined and explains itself in a bubble with an example; every number answers *Why?* ([spec/words.md](spec/words.md)).
- **Switch off any time.** No save button and nothing to lose: the phone can be locked or switched off mid-card, and the game comes back at the same minute ([spec/saves.md](spec/saves.md)); signed in with Google, the life goes on on another device ([spec/cloud-save.md](spec/cloud-save.md)).
- **Collections.** The Hardware Codex, the 📖 Dictionary of the trade's words, the Tech History cards, the Photo Album (one picture a year), the achievements, and the **Life Gallery** of finished lives to reread and compare.

## The story

The hero (default name **Alex**, any look — chosen on the start screen) is **18 on the 1st of September 2010, the first day of a computer science bachelor's** (born on 30 August 1992 by default — the birthday can be changed on the start screen within the year that keeps 18 on the first day) at a university in a medium-sized city. They move into a shared dorm room with **Max**, have an old 2006 laptop from their parents (2 cores, 2 GB of RAM, a slow hard disk), 6 000 of savings from a summer job after school, the parents' monthly help and — if the first session goes well — a **stipend**. Four student years ([spec/university.md](spec/university.md)) teach the game's rhythm: classes and exam sessions, the stipend that depends on the grades, a part-time job that eats study time, clubs, contests, the first love, the summer internship, the thesis.

Seven chapters follow the real eras of the trade ([spec/timeline.md](spec/timeline.md)):

| # | Years | Age | Chapter | What it is about |
|---|---|---|---|---|
| 1 | 2010–2014 | 18–22 | **Hello, World** | The university: classes, exams, the stipend, student jobs, the dorm with Max, the first PC built from parts with saved money, the internship, the thesis, the diploma |
| 2 | 2014–2016 | 22–24 | **Stack Overflow** | The first full-time job, junior to middle, the first rented flat, the first conference, maybe a master's alongside |
| 3 | 2017–2019 | 25–27 | **Merge Request** | Senior, a relationship, the crypto craze and its GPU prices, a relocation offer, rent or a mortgage |
| 4 | 2020–2022 | 28–30 | **Work From Home** | The pandemic: the home office becomes the workplace, the chip shortage, a wedding, ChatGPT at the chapter's end |
| 5 | 2023–2027 | 31–35 | **The AI Era** | Layoffs, AI tools, the juniors' market shrinks, learning to work with agents, the first child, lead or architect |
| 6 | 2028–2034 | 36–42 | **The Long Game** | The invented future begins: the hero's own path (CTO, founder, teacher, architect, part-time), a second child, a house |
| 7 | 2035–2042 | 43–50 | **Legacy** | The kids grow up; a child (or a young mentee) asks to build their first PC together — the bookend of the first laptop; the 50th birthday |

The recurring cast: **Max** (the dorm roommate and the friend for life — birthdays, a startup offer in chapter 3 or 5), **Dana** (a senior colleague at the internship and the first job, a mentor if the hero asks), **the partner** (met by one of several ways, named by the player), **the kids**, **the parents** (send money in the student years, help in hard times, need help later), **Byte** the cat (if adopted). No one dies, no one leaves for good.

**The 50th birthday — 30 August 2042 by default, at the end of summer — is the end of the story**: a party with everyone the hero kept in touch with, then the **Memoir** tells the life as it was played (from the year logs), with its title (*The Balanced Architect*, *The Workaholic CTO*, *The Family Hacker*…), the wheel of life and the photos, and the life goes into the **Life Gallery** ([spec/saves.md › The Life Gallery](spec/saves.md#the-life-gallery)) — to reread, compare with other lives and share as a picture. Then **Keep living** (the game goes on without chapters, to 2050) or **A new life** (New Game+ with another start: self-taught from 2014, a career switch at 30 in 2018, a freshman of 2022 into the AI era).

## The loop

The game runs by itself; the player steers it.

1. **The routine** — two 24-hour plans, *Weekday* and *Weekend*, set with sliders: sleep, work, learning, side project, sport, family, friends, hobby and rest; commute and chores are filled in automatically from the job, the home and what money buys (a dishwasher saves time). Next to every meter the routine shows its weekly effect (▲▲ / ▲ / – / ▼ / ▼▼), live while a slider moves. Presets: *Balanced*, *Crunch*, *Study sprint*, *Family first*, *Recovery*. See [spec/life.md](spec/life.md).
2. **Time flows** at the chosen speed: the clock runs, the hero does what the routine says, money ticks, the meters move, the skills grow.
3. **Something comes up** — an offer, an invitation, an illness, a market change, a purchase that is due. Important ones pause the game with a card; small ones can be left to the **autopilot** (the player's standing answers, see "Idle play").
4. **Monthly** the salary (in the student years the stipend, the parents' help and the student job's pay) arrives and the bills go out (the Money tab shows the month's line). **Every six months** a performance review (in the student years the exam session). **Every birthday** the yearly report.
5. **Long-term choices** are made any time from the tabs, with the game running or paused: the skills in focus, job search, purchases, PC upgrades, home, savings and investments, life goals.

### The balances

The game is built on trade-offs, each visible in the numbers:

| Balance | Example |
|---|---|
| **Work ↔ life** | Overtime raises performance and money, lowers Calm, Rest, Family, Friends |
| **Saving ↔ spending** | A cushion and investments vs a good chair, a vacation, a faster PC that pays back in speed and health |
| **Now ↔ later** | Learning and side projects cost evenings today and raise the salary in two years |
| **Depth ↔ breadth** | One skill to a high level (big salary in its niche, a risk when the market turns) vs several skills (safer, lower ceiling) |
| **Stability ↔ risk** | A bank or a big company vs a startup with equity, freelance, an own product |
| **Money ↔ time** | Delivery food, a cleaner, a dishwasher, a home robot, a home close to work: money buys hours |
| **Office ↔ home** | Commute and colleagues vs no commute, isolation and a home office that has to be good |
| **Old ↔ new** | A legacy stack pays well and is calm vs the new trend that may fade or explode |
| **Self ↔ others** | Own sport and hobby vs partner, kids, friends, helping parents |
| **Buy ↔ build** | A ready PC (quick, costlier, less knowledge) vs assembling from parts (cheaper, teaches, fun) |

### Goals

No goal is required and none can be failed; they give a direction and a reason to plan.

- **Life Dreams** — at the start the player picks **three** from a list (changeable once per chapter): *Lead by 35*, *Your own home*, *A family with kids*, *Run a marathon*, *The dream PC*, *A year's cushion*, *Speak at a conference*, *Launch your own app*, *Live abroad*, *Teach others*, *Financial freedom by 50*, *Never burn out*. Each shows its progress in 🎯 Goals; a fulfilled dream gets a photo in the album and a line in the Memoir.
- **Chapter goals** — three per chapter, one each of **career**, **health** and **life** (chapter 1: *Graduate with a job offer in hand* · *Keep Rest above 50 through every exam session* · *Build your first PC*). Each gives ★; all three give the chapter's card in the album. A missed one shows "not this time" in the report.
- **The wheel of life** — eight sectors 0–10: Career, Money, Health, Mind, Love & Family, Friends, Growth, Home. Its area is the **Life Balance** score shown in every report; a round wheel scores more than a spiky one of the same total.
- **Achievements** — small and kind (*First salary*, *No hints needed*, *Saved by the backup*, *A chair for your back*, *Ten years of sport*).

## Time and length

The sim steps by the **hour** (the routine's blocks), the screen shows the clock.

| Speed | One game day at 1× | One game year at 1× | One game day at 8× | One game year at 8× | 2010 → 2042 at 8× |
|---|---|---|---|---|---|
| ⏸ Pause | — | — | — | — | — |
| ▶ | 16 s | ≈ 97 min | 2 s | ≈ 12 min | ≈ 6.5 h |
| ▶▶ | 8 s | ≈ 49 min | 1 s | ≈ 6 min | ≈ 3.2 h |
| ▶▶▶ | 3.2 s | ≈ 19.5 min | 0.4 s | ≈ 2.5 min | ≈ 1.3 h |
| ⏭ Skip to the next event | as fast as it goes, stops at the next card | | | | |

**The game pace** (Settings, *Game pace* 1× · 2× · 4× · 8×, `GAME_PACES`) multiplies every speed: a day lasts `DAY_SECONDS` (the 1× column) divided by the pace. **1× is the default**; 8× is the pace the game had before the setting, and the lengths below are measured at it.

With the decisions, the assembly and the reports, **the story takes about 5–8 hours** at a mix of speeds, **40–80 minutes a chapter** (the university, full of sessions and cards, is the longest to play; the later chapters have more calm years for ▶▶▶ and ⏭); a session of **20–40 minutes is 2–3 game years** — the size of a child's daily phone time. The numbers go into `constants.js` (`DAY_SECONDS`, `GAME_PACES`) and are measured by the bot (see "Testing").

- **Auto-pause** on a card that needs a decision (an offer, a life event, an illness, a birthday report). A setting chooses which cards pause: *All*, *Important only* (default), *None* (the autopilot answers, see below). **After the answer the time runs on at the speed it had** (a card at ▶▶▶ is answered and ▶▶▶ goes on; the next waiting card comes first); a speed the player picks while the card is open, ⏸ included, wins. A card that just came takes no tap for a moment (`CARD_ARM_MS`), so a tap already on its way — to the tab bar under a phone's bottom sheet — never answers it unseen.
- **The screen shows the hour on the clock:** the HUD's *now* line and the scene both show `S.now`, which the sim sets for the hour the clock is in (the activity, its detail, the place and the vignette of an outing — an exam in the exam room, a student job at its place); the scene never picks a place itself.
- **Never lost.** The whole state is saved every 5 real seconds while the time runs, at once after every decision and synchronously when the page is hidden (`visibilitychange`, `pagehide`, `freeze`), into two rotating slots plus a birthday slot; the game pauses itself when hidden. Opening it again shows **Welcome back** and **Continue** puts the player on the same minute, the same card, the same assembly step, paused. Details in [spec/saves.md](spec/saves.md).
- **While away** — off by default (the life does not run without the player). A setting *Life goes on while I'm away* runs the routine for the time away, capped at **one game month**, the autopilot answering the cards, and shows a short "While you were away" summary.

### Idle play

The game is meant to be left running: a good routine keeps the hero fine for months.

- **Autopilot for small things** — standing answers the player sets once ("Go to friends' birthdays if Friends < 60", "Buy the same food", "Decline conferences abroad", "See a doctor at the first symptom"). Every answer it gives goes into the **Life feed** with a one-tap *Undo / change the rule* where undo is possible.
- **When a warning is ignored** — a meter low for weeks: hints (a feed line every two weeks; a nudge closed with ✕ counts), then a warning card with cheap fixes, then a consequence card with its reason, cost and way back; one escalation per area, reset when the meter recovers, gentler on Easy, stricter on Hard; the meter's *Why?* and the 🏠 Health view show the step ([spec/life.md › When a warning is ignored](spec/life.md#when-a-warning-is-ignored)).
- **Gentle nudges** — a meter falling for three weeks gets a small amber hint in the HUD ("Rest is falling: move 0.5 h from Hobby & rest to Sleep?"), with **Apply** in one tap and ✕ to close it. **Any change of the day plan** — a slider moved, a ready plan (Crunch too), a nudge applied, on the weekday or the weekend — drops every nudge shown (they were built from the old plan and may be done already) and starts every meter's count of falling weeks again (`Autopilot.planned`, from `Routine.set` and `Routine.preset`): a nudge comes back only after three falling weeks measured on the new plan. The other advice that reads the plan is built from the plan as it is now: the "Why?" sheets of the meters, and the 💼 job view's performance hints (the overtime line says the overtime already gives all it can at its most, and the Crunch note says the hero is on it when the plan already has its overtime, instead of offering it).
- **The Life feed** — a timeline of what happened (salary in, a skill level up, a card answered, a market change), so a player who looked away knows what moved and why.

## Difficulty

All three levels can never be lost; they change how hard the balance is.

| | **Easy** (*Cozy*) | **Medium** | **Hard** (*Realistic*) |
|---|---|---|---|
| Meters' drift | ×0.7 | ×1 | ×1.3 |
| Salaries | +15 % | as the table ([career.md › Salaries](spec/career.md#salaries)) | −10 % |
| Market swings, layoffs | gentle | as history | stronger, more often |
| Inflation | none shown | 2 %/yr | as history (incl. 2022) |
| Exams | chances +15, retakes in the holidays don't shorten them | as written | chances −10, two debts = repeat the year |
| Interviews | no questions | easy questions | harder questions, more rounds |
| Assembly hints | always on | on request | after a failed boot |
| Autopilot | on by default | off by default | off by default |

The choice is on the start screen and in the pause menu (it can be changed in a running life; the Memoir notes the levels played), remembered as `devLife.difficulty`.

## Settings

- **Language** EN · RU · SV (every text through `tr()`, tables `data/lang-ru.js`, `data/lang-sv.js`), see `docs/languages.md`.
- **Sound** On / Off on the start screen and in the pause menu (`devLife.sound`): soft effects (keys, notifications, coins, coffee, the cat), an optional generated lo-fi loop (*Music* On / Off under Sound), all through one master gain.
- **New-word bubbles** On / Off and **Simple mode** (numbers shown as words) — see [spec/words.md › Settings](spec/words.md#settings).
- **Export life** / **Import life** (a JSON file) — see [spec/saves.md](spec/saves.md#coming-back).
- **Speed** default, **Auto-pause** (*All* / *Important only* / *None*), **While away** (Off / On), **Units** (kg/cm or lb/ft for weight and height; money has no unit to choose — see "Money" below), **Game pace** 1× / 2× / 4× / 8× (the last row: every speed × it, 1× by default — see "Time and length").
- **Money** is one currency for the whole world of the game with no name and no sign: amounts are **plain numbers grouped by thousands with a space** (`12 500`, `1 250 000`; the same in EN, RU and SV), with a small coin 🪙 where it helps (the top bar, a card's money effect, a price in the shop) and never *kr*, *€*, *$* or *¤*. Their sizes are those of **Swedish kronor in the game's year** (a student room ≈ 3 000 a month in 2010, a junior's salary ≈ 32 000 before tax in 2014, a mid-range graphics card ≈ 3 500 in 2016), growing with the difficulty's inflation; the city stays a neutral medium-sized European one. The money tables are in [university.md › Money](spec/university.md#money), [life.md › Money](spec/life.md#money) and [Home](spec/life.md#home), [career.md › Salaries](spec/career.md#salaries) and [computer.md › The parts](spec/computer.md#the-parts).

## Controls

- **Desktop:** mouse for everything; **Space** pause / play, **1–3** speeds, **N** skip to the next event, **R** routine, **Tab**/**Shift+Tab** the tabs, **Esc** closes a card or opens pause; **Space**/**Enter** click the visible overlay button.
- **Touch:** taps and drags only (the assembly is drag-and-drop with large snap zones); bottom tab bar; cards as bottom sheets in portrait. No joystick — this game has no movement. Fullscreen from **Start** on touch devices (`docs/mobile.md`).

## Cheats

Keyboard only, each with a banner; a life with any cheat is marked *cheated* in its Memoir and does not count achievements.

| Key | Effect |
|---|---|
| `Shift+Y` | +1 game year |
| `Shift+1`…`Shift+7` | Jump to the start of chapter 1–7 (a generated typical life up to there) |
| `Shift+X` | Pass the current exam with Excellent / defend the thesis |
| `Shift+M` | +100 000 money |
| `Shift+F` | All meters to 80 |
| `Shift+O` | A job offer now |
| `Shift+E` | A random event now |
| `Shift+B` | The birthday report now |
| `Shift+H` | Every part of the current year in the shop, the Codex fully open |

As built (`sim/cheats.js`, sessions 2 and 4): `Shift+Y` runs a year with every card answered as the autopilot would (its `auto` choice, else its `ignore` one); `Shift+2`…`7` run a **typical life** up to the chapter's first day — the autopilot on with the Balanced bot's standing answers and, once a month, its moves (a summer job and the internship, the shared flat, furniture and helpers, savings, a home to buy for the family, a new PC when the old one is slow) — in slices of `CHEAT_FORWARD_SLICE_MS` a frame with a progress banner (about 1–3 s of real time to chapter 7), the player's autopilot settings restored after it; `Shift+1` starts the same hero's life again. `Shift+X` passes the first subject without a grade; `Shift+B` fires the birthday (its cards and the birthday report); `Shift+O` brings a job offer through the list (its card opens as any offer's); `Shift+H` opens every card of the Hardware Codex (the shop already shows every part of the year).

## Storage

`localStorage` keys start with `devLife.`: `devLife.life.v1.a` / `.b` (the running life, two rotating slots), `devLife.life.v1.bday` (the last birthday's state), `devLife.life.v1.log` (the past years, compact), `devLife.lock` (the open tab's heartbeat), `devLife.gallery` (the Life Gallery), `devLife.codex` and `devLife.dictionary` (kept across lives), `devLife.settings`, `devLife.difficulty`, `devLife.sound`, `devLife.lang`; for the cloud save `devLife.cloud` (the Google account the life syncs with) and `devLife.auth` (its session, kept by supabase-js). All of it under about 1 MB, as the origin is shared ([spec/saves.md › Size](spec/saves.md#size)).

## Cloud save (sync through Google)

Optional, on top of `localStorage`, following `docs/cloud-save.md` in full: signed in with Google on the start screen, the running life, its past years, the Life Gallery, the Codex and the Dictionary sync between devices — the copy further on in the life wins, a life started later wins over an older one, the Gallery and the collections are joined, nothing is ever merged under the player. What travels, the merge, the sync, the start screen's states and the tests are in **[spec/cloud-save.md](spec/cloud-save.md)** — read it before touching `core/cloud.js`, `sim/cloudsave.js` or `supabase/`.

## Files

Plain scripts in dependency order, as `docs/code-layout.md` says:

```
dev-life/
├── SPEC.md, spec/*.md, README.md, README_RU.md, README_SV.md
├── index.html, styles.css, constants.js, game.js       # entry points; game.js the thin loop
├── data/      # meters.js (the meters' and activities' ids, icons and names, shared by every part),
│              # eras.js (chapters, history events by year), market.js (demand by skill and year),
│              # university.js (subjects, timetables, the stipend's rules, student jobs, clubs),
│              # skills.js, jobs.js (companies, titles, offer templates), parts.js (PC parts by year),
│              # desk.js (furniture and gear), homes.js, cars.js (the garage's cars), kids.js (the kids' choices by age,
│              # where they go at 19), neglect.js (the areas of "When a warning is ignored"), events.js (event cards), questions.js
│              # (interview questions), codex.js (Hardware Codex cards), glossary.js (the Dictionary's
│              # terms in EN, RU, SV), goals.js, lang-ru.js, lang-sv.js, icons.js (the drawings of the
│              # symbols and emoji, generated by tools/icons-build.js)
├── core/      # bus.js, rng.js (seeded), calendar.js (hours and dates, no JS Date), i18n.js, icons.js,
│              # storage.js, audio.js, cursor.js (hidden in fullscreen), update.js (new deploys, the worker),
│              # cloud.js (the Google sign-in and the sync, spec/cloud-save.md)
├── sim/       # state.js, clock.js, routine.js, meters.js, body.js, money.js, skills.js, market.js,
│              # university.js (semesters, exams, grades, stipend, thesis),
│              # career.js, offers.js, people.js, home.js (and renting a home out), garage.js (the cars), kids.js (how
│              # each child grows, their choices and costs, leaving home), neglect.js (the warnings and the consequences of
│              # a meter left low), events.js,
│              # autopilot.js, computer.js
│              # (compatibility and performance), goals.js, yearlog.js, save.js (slots, checksum,
│              # migrations), gallery.js (a finished life turned into a Gallery entry), cloudsave.js (what
│              # travels to the cloud and the merge), cheats.js
├── art/       # palette.js (the colours by time of day), hero.js (the puppet: age, weight, clothes,
│              # glasses), rooms.js (the API, the dorm, the shared flat), homes.js (the other homes), houses.js (the
│              # terraced and the big house), furniture.js, cars.js (the cars in a side view),
│              # pc-parts.js, city.js (the window's view by era),
│              # people.js, flag-gb/ru/se.svg (the language switcher)
├── render/    # scene.js (the home cut-away), desk.js (the desk close-up), garage.js (the garage's picture), assembly.js, vignettes.js
│              # (the API, the student places), vignettes-work.js (the work and life places), vignettes-home.js
│              # (the family at home: a card's picture), vignettes-trips.js (a vacation: by the sea, at a cabin),
│              # photo.js (the polaroid)
├── ui/        # hud.js, routine.js, tabs.js (the tab host), tabs/*.js (uni, career, learn, pc, life,
│              # money, goals), card.js, offer-compare.js, interview.js, profile.js, market-chart.js,
│              # shop.js, assembly.js, codex.js, garage.js (the 🏠 tab's 🚗 Garage view), kids.js (its 🧸 Kids view),
│              # birthday.js, memoir.js, start.js (Welcome back), pause.js, glossary.js (term marks,
│              # bubbles, the 📖 Dictionary), why.js (the "Why?" sheets), gallery.js, sounds.js
├── tools/     # life-bot.js (headless lives by policy), save-check.js, terms-check.js, saves/ (old
│              # versions' saves for the migrations), sim-files.js, balance-report.js, make-fixtures.js,
│              # parts-check.js, fixtures/ (sample states: dorm-2010, flat-2016, family-2025, house-2038),
│              # fixtures-check.js (the fixtures against the state's shape), play-check.js (a life played in
│              # the browser through tools/cdp.js), showcase-slides.js (the GIF's slides and screenshot.png),
│              # cloud-check.js (the cloud merge, Node), cloud-browser.js (the sync with tools/cloud-mock.js),
│              # freelance-check.js (freelance against a job), trip-shots.js (the vacation's pictures and cards),
│              # garage-shots.js (the garage's pictures, the Garage view, a home rented out, the new houses)
│              # kids-shots.js (the 🧸 Kids view, the kids' cards, the 💰 tab's kids' lines)
│              # neglect-shots.js (a meter's step in Why?, the Health view's warnings, a warning and a consequence card,
│              # the evening during a time apart)
├── lib/       # supabase.min.js (supabase-js, vendored: the cloud save)
├── supabase/  # schema.sql (the devlife_saves table and its row-level security)
├── docs/      # showcase.gif (the chapters, made from tools/showcase-slides.js), balance/ (the balance report)
└── icon.svg, icon-maskable.svg, PNG icons, manifest.webmanifest, sw.js, screenshot.png
```

## Testing

- **`tools/life-bot.js`** runs whole lives 2010 → 2042 headless in Node with a seed and a **policy**: *Balanced*, *Workaholic*, *Homebody*, *Saver*, *Spender*, *Learner*, *Party student* (skips classes, works and goes out in the student years), *Do nothing* (default routine, autopilot on, never opens a tab). It prints each year's line (title or the student's average grade, money, net worth, weight, meters, wheel) and checks the design's promises:
  - *Do nothing* graduates (maybe with retakes) and ends 2042 alive and well enough (no meter stuck at 0 for over a month, a job most of the time, money ≥ 0) — "cannot be lost";
  - in the student years a balanced routine keeps the base stipend and affords the first PC by the 3rd year; a student job without study loses the stipend but still graduates; *Party student* ends with retakes, not expelled;
  - *Balanced* gets the highest Life Balance, *Workaholic* the highest net worth and the lowest Friends and Family, *Learner* the highest skills, *Homebody* the best Mood + Calm and the lowest career — the trade-offs are real;
  - *Workaholic* burns out a few times (1–5), the others at most once; the Money sector at 50 spreads the policies (not 10 for all); every salary stays within its title's band; money never below 0 and no net worth above 100 M in any life;
  - when a warning is ignored: a few consequences in a bad life (at most 6 in 32 years — *Learner* at its desk and *Workaholic*, who puts every warning off, have the most), at most one for *Balanced*;
  - the policies use the new things as their names say (session 8): *Learner* a long list of skills in focus, *Balanced* and *Workaholic* a few (more once those are at the top), *Do nothing* none (all, up to level 5); *Balanced* and *Homebody* take their paid vacation days (a week by the sea and two at a cabin in summer, a long weekend in February, Christmas at home), *Workaholic* none of its own, *Spender* a week by the sea twice a year, *Saver* a cabin; *Saver* rents its old flat out; cars — *Spender* the premium one, a family the family car, *Saver* a used one with a child; the kids — *Spender* private, *Balanced* a maths tutor, *Saver* and *Homebody* coding together; the warnings — the autopilot's cheap fix, *Workaholic* *Not now* and the quickest way back;
  - every policy can reach at least one Life Dream; no dream is out of reach for every policy;
  - the measured length of a year at ▶ matches "Time and length".
- Determinism: the same seed and the same inputs give the same life (the bot runs twice and compares).
- **`tools/balance-report.js`** — the balance over several seeds: every policy for the whole story on Medium (and Balanced and Do nothing on Easy and Hard), in parallel child processes, ≈ 1 minute; it checks the promises above on every seed (and Easy cozier, Hard harder, the length by speed), prints a summary and writes [docs/balance/report.md](docs/balance/report.md) (each policy by chapter, the difficulties, the dreams) with SVG charts (`node dev-life/tools/balance-report.js [--seeds 1-3]`). Run it after any change to a number of `constants.js` or a sim's rule; **the tuning decisions and their reasons are in [docs/balance/README.md](docs/balance/README.md)** — the next balance pass starts there.
- **`tools/card-stats.js`** — for balance work: which cards fire per policy (the bot's policies) and year, how often, with which choice, and their summed effects on the meters, money, hours, sleep debt, study and XP, over one seed or a range; `--exams` lists every exam with its progress, Rest, Calm and sleep debt and the cards before a failed one (`node dev-life/tools/card-stats.js --policy balanced --seeds 1-5 --kind student --exams`).
- **`tools/freelance-check.js`** — is freelance a fair trade: the Balanced life of a seed twice, one going freelance on `--from` (2018), the work money after tax a year less the pay cut for unpaid and sick days and the own insurance and pension, the hours and the days off of both; fails when the freelancer earns more than × 1.15 of the employee at its own hours or less than × 0.9 an hour (`node dev-life/tools/freelance-check.js --seeds 1-3 [--hours 8]`). Run it after changing `FREELANCE_*`, `VACATION_DAYS` or `SICK_PAY` ([docs/balance/README.md](docs/balance/README.md)).
- **`tools/save-check.js`** — saves and reloads at random moments and expects the same life, survives a half-written slot, migrates old saves, keeps the size budget ([spec/saves.md › Testing the saves](spec/saves.md#testing-the-saves)).
- **`tools/cloud-check.js`** and **`tools/cloud-browser.js`** — the cloud save's merge in Node and its sync in the browser with a mocked Supabase ([spec/cloud-save.md › Testing](spec/cloud-save.md#testing)).
- **`tools/terms-check.js`** — every term mark exists in the glossary in three languages, the same terms in every translation, the texts' lengths ([spec/words.md › Term markup](spec/words.md#term-markup)); run it with `tools/i18n-check.js` before committing.
- Browser checks with `tools/cdp.js`, short, one at a time (`docs/testing.md`); recipes that put the game into a state go into this spec as they appear. **`tools/play-check.js`** plays a life in the page after every merge: New life, three weeks at ▶▶▶ with the cards answered, the 🗓️ Day tab's sliders (each check that must not race the running clock from a still state: paused, the cards answered, conditions waited for rather than slept for) and a skill ticked in focus there and in 📚, ⏭, the page hidden, a reload into Welcome back on the same minute, card and tab, Shift+3 and Shift+5 (a typical life to the chapter: a job, a home, the family in the scene at evening), the 🏠 Life tab's four views, 🖥️ (also from a click on the desk in the scene), 💼 and 📚, a job offer's comparison card holding the clock, a phone (its Day and 🏠 tabs), the cheat keys and a language switch; it fails on any page error (`node --experimental-websocket tools/cdp.js dev-life/tools/play-check.js <out-dir> --limit 300`). Recipes from the console: `Events.offer('max-snoring')` opens a card now; `Cheats.run('year')` runs a year; `Cheats.run('chapter5')` lives a typical life to chapter 5 at once (the keys run it in slices); `LifeTab.open('people')` opens the 🏠 tab on a view; `Computer.breakPart(Computer.main(), Computer.main().parts.storage[0])` kills the drive in use (its card, then the shop and the assembly with the dead drive out); `Career.take(Offers.roll({ tpl: 'max-startup', title: 'founder', company: 'Byteforge', source: 'max' })); S.career.startup.next = S.hour; Career.month()` plays a startup's yearly turn now (its card; `S.career.startup.turn = 2` first for the last one: a buyer or the end); `Career.goFreelance()` makes the hero a freelancer (the offer comparison's ≈ month); `Career.perfInfo()` / `Career.promoInfo()` print what moves the performance and the next title's conditions. Learning: `Skills.toggle('web')` puts a skill in focus or takes it out (`Skills.setFocus([])`: none, all of them learned up to `SKILL_ALL_MAX`), `Skills.target()` is the skill the next hour goes to and why (`cap`: nothing picked and all at that level), `Skills.pool()` the skills taking turns, `Skills.share(20)` how 20 hours would split. Offers (on `FIXTURES['flat-2016']()`): `Offers.board()` / `Offers.vacancy(Offers.board().list[0].id)` / `Offers.boardApply(id)` (the month's *Jobs to grow into*), `Offers.slices('backend')` (*Pay and skills by level*), `Offers.setFilter('pay')` then `Offers.deliver(Offers.roll())` (an offer the filter may hold back into `S.career.filtered`, `Offers.unfilter(id)`), `Career.quitOutlook()` / `Career.freelanceQuote()` (*If you quit: what next*). Study and work: `University.jobs()` / `University.jobPreview('cafe')` / `University.takeJob('cafe')` (the 🎓 *Work while you study*); `Offers.outlook()` is the 🎓 *If you leave now* card; `University.dropOut(); University.comeBack('evening')` (or `'full'` without a job) waits for the next term (`S.uni.back`, `University.studyInfo()`, `University.cancelStart()`); on `FIXTURES['flat-2016']()` `University.startMaster('part')` starts the evening master's on 1 September. Homes: `S.money.cash = 5e6; Home.move('own-flat-4', false, true)` buys the 4-room flat and keeps the own home (`Home.kept()`, `Home.saleQuote(id)`, `Home.sell(id)`; the 🏠 tab's *Your other homes*); the 🚗 Garage (session 8): `LifeTab.open('garage')`, `Garage.buy('used-small')` (or `Home.buyHelper('car')`) and `S.routine.plans.weekday.commute` show the car's shorter way, `Garage.quote('family', 0)` / `Garage.swap(0, 'family')`, `Garage.sell(0)`, `Garage.commute()`, `Garage.worth()`, a second car needs a partner living at home who works; renting out (the home kept above, `id = Home.kept()[0].id`): `Home.letQuote(id)` (the rent, what is kept, what is left after its costs), `Home.letOut(id)`, then three weeks for the tenant (`Home.tenants()`), `Home.stopLet(id)` (a month's notice), `Events.offer('tenant-boiler')`; the new houses: `S.hour = Cal.hourOf(2027, 3, 1); S.money.cash = 9e6; Home.move('villa')` (or `'town-house'`, from 2018); `node --experimental-websocket tools/cdp.js dev-life/tools/garage-shots.js <out-dir> --limit 200` draws the garage's picture for every case at day, evening and night and the views on a desktop and a phone (look at each); a mortgage for one person: `S.people.partner = null; S.money.cash = 5e5; Home.quote('own-flat-2')` (its `bank` check) and `Home.move('own-flat-2')`, then `Home.repayQuote(1e5)` / `Home.repay(1e5)` (the 💰 tab's *Pay … early*); the bank's letters: `S.money.cash = S.money.savings = S.money.fund = 0; S.job = null` and live a few months (a missed payment → *A letter from the bank* ×2, *The bank's last letter*, *The bank sold your home*), or `Home.missed(5000)` for the note at once; `Money.fundInfo()` is the 💰 index fund's card; `node --experimental-websocket tools/cdp.js dev-life/tools/homes-sheet.js <out-dir> --all` draws every home at day, evening and night (look at each: none empty, nobody standing in the air). Days off: `Career.vacationInfo()` (the paid days left), `Career.daysOffQuote('vacation', 7)` / `Career.daysOffQuote('sick', 3)` (what a card's line says), `Events.offer('time-off')` (the 💼 *Plan time off* card), `Routine.special('vacation', 7, 'sea')` (or `'cabin'`) starts a trip now (the scene's beach, the HUD's *By the sea*; `S.job.cut` the pay to come off the next salary); `Career.goFreelance()` then `Career.freelanceQuote()` / `Career.coverMonth(g)` (the own insurance and pension); `node --experimental-websocket tools/cdp.js dev-life/tools/trip-shots.js <out-dir> --limit 240` draws the beach and the cabin for every activity at day, evening and night, alone and with the family, and the cards and the 💼 views of days off (look at each). Kids (session 8, on `FIXTURES['family-2025']()` or `['house-2038']()`): `LifeTab.open('kids')` (the 🧸 view), `Kids.groups(S.people.kids[0])` (the choices open at their age), `Kids.set(S.people.kids[0].id, 'care', 'nanny')` (the line `nanny`, the weekday's chores −1.5 h), `Kids.preview(k, 'school', 'private')` (▲▼ before choosing), `Kids.target(k)` (where Learning and Wellbeing head and why), `Kids.total()` (the kids' lines a month); leaving home now: `const k = S.people.kids[0], t = Cal.at(S.hour + 24); k.born = { y: t.y - KID_LEAVES_AGE, m: t.m, d: t.d };` then live a day (the card *{kid} leaves home*, the achievement *Raised a child*); `Events.offer('kid-care', { kid: 'Mia', kidId: k.id, pub: 1700, priv: 5100, nanny: 12100 })` / `'kid-school'` show the birthdays' cards; `node --experimental-websocket tools/cdp.js dev-life/tools/kids-shots.js <out-dir> --limit 200` takes the 🧸 view on a desktop and a phone (a one-year-old, a teen and a schoolkid with their choices, a child who left home), the cards *turns one* and *leaves home*, the 💰 tab's kids' lines (look at each). When a warning is ignored (session 8, `sim/neglect.js`): `Neglect.list()` (every area not fine, its step in words), `Neglect.status('back')`, `S.neglect.areas.love` (the state); to see the steps keep a meter low and live weeks — `for (let w = 0; w < 14; w++) { S.meters.back = 15; Clock.advance(24 * 7) }` (answer the cards: *Not now* goes on to the consequence); a card now: `Events.offer('neglect-love-divorce', { partner: S.people.partner.name, counselling: 4800, nArea: 'love', nStep: 'warn', meter: 'love', weeks: 9, warned: 4 })` (its *Why now* line), `Events.offer('neglect-love-apart', …)` then *Give them time* (the partner away: `S.people.partner.away`, the scene without them), `Events.offer('neglect-eyes-cons', { laser: 16000, eyeCourse: 2400, nArea: 'back', nStep: 'cons', meter: 'back', weeks: 14, warned: 4 })`; `node --experimental-websocket tools/cdp.js dev-life/tools/neglect-shots.js <out-dir> --limit 200` takes the Why? sheet with a step, the 🏠 Health view's warnings, the cards *The optician warns you*, *{partner} talks about divorce*, *Your eyes need help now*, *A time apart* and the evening at home without the partner, on a desktop and a phone (look at each).
- **`tools/saves-browser.js`** drives two real tabs (the lock: the second tab says "open in another tab", **Use here** takes over, the first stops saving) and a faked time away (While away runs the month and shows its summary card) (`node --experimental-websocket tools/cdp.js dev-life/tools/saves-browser.js <out-dir> --limit 240`).
- **`tools/device-check.js`** goes through nine screen sizes (small phone to wide desktop, both orientations, tablets): every screen and tab, a card, the offer comparison, the shop, the assembly by touch, the Codex, the pause menu and the Dictionary — no horizontal overflow, nothing cut off or overlapped, touch targets ≥ 44 px, the scene fitted beside the meters — and the frame rate at idle (`node --experimental-websocket tools/cdp.js dev-life/tools/device-check.js <out-dir> --limit 1400`, about 15 min; `DEVICE_ONLY=…` picks sizes, `DEVICE_FPS=1` measures only the frame rate).
- **`tools/showcase-slides.js`** — the slides of `docs/showcase.gif` (one life of seed 9 through the chapters: the dorm 2010, the first PC on the bench, a shared flat 2015, an own flat 2018, the home office 2020, the AI era 2024, a birthday report 2031, the house 2033, the Memoir 2042, each a typical life lived up to its moment with `Cheats.forward`, an English caption in the corner): `node --experimental-websocket tools/showcase.js dev-life` remakes the GIF (about 1 minute, `--no-dither` keeps it near 2 MB); run through `tools/cdp.js` itself it takes the gallery card's `screenshot.png` (the house at evening, 1280 × 720): `node --experimental-websocket tools/cdp.js dev-life/tools/showcase-slides.js <out-dir> --limit 200`. Remake both when a chapter's look changes.
- **`tools/sound-check.js`** plays every effect and a few bars of the music into an OfflineAudioContext and checks that the only node into the speakers is the master gain and that it is 0 with Sound off, also after a reload (`node --experimental-websocket tools/cdp.js dev-life/tools/sound-check.js <out-dir> --limit 120`).

## Build order

Seven sessions, each with up to four tracks in parallel (a sim track and a content track in Node, one or two visual tracks), merged and checked by the main session — the full plan, the files each track owns and the rules that keep parallel work safe are in **[spec/plan.md](spec/plan.md)**:

1. **Foundations and the look** — the contracts, the skeleton, the core sim headless, the save; the art direction on one frame (approved by the user).
2. **Chapter 1 playable** — the university sim, the first terms and student cards, the living scene, the UI kit (HUD, cards, routine, *Why?*, bubbles, Dictionary, Welcome back).
3. **Career and the computer** — the career sim, the parts and their compatibility, the career UI and the offer comparison, the drawings of places and parts.
4. **Life and building a PC** — people, homes, illness, the autopilot, the timeline's content, the shop and the assembly, homes and the family drawn; the first whole-life balance.
5. **Goals, reports, the Gallery, the saves, the sound.**
6. **Balance and polish** — the length and the trade-offs tuned, the texts audited, phones and tablets.
7. **Release** — PWA, READMEs, the showcase GIF, the gallery card.

<a id="open-questions"></a>

## Settled questions

The first draft's open questions, answered by the user; the spec is written to these decisions.

1. **Money — Swedish kronor magnitudes, no currency sign.** One currency for the whole world of the game; every price, salary, rent, stipend, part and cheat has the size of **Swedish kronor (SEK) in the game's year**, growing with inflation from 2010 to 2042. Amounts are shown as plain numbers grouped by thousands (`12 500`) with a small coin 🪙 where it helps — no *kr*, *€*, *$* or *¤*. The world stays a neutral medium-sized European city; only the numbers follow SEK. See "Settings › Money".
2. **Real names of PC parts.** Real model names and the top brands up to 2026 (*Intel Core i5-2500K*, *AMD Ryzen 7 1700*, *NVIDIA GeForce GTX 1060*, *Samsung 850 EVO*, *Corsair*, *ASUS*, *Noctua*…), so the player learns what a real shop shows; from 2027 invented models in the brands' real naming style, labelled *forecast* as the invented future. See [computer.md › Names](spec/computer.md#names).
3. **The hero.** Any look and a name of the player's choice (default name *Alex*).
4. **The university's length.** A **four-year bachelor's** (2010–2014) with an **optional two-year master's** (2014–2016, full time or alongside a job), as in [spec/university.md](spec/university.md).
5. **Romance and children** stay family-friendly and gentle (no breakups after moving in, no divorce, no loss); the player decides whether to have a partner and kids at all. A love neglected for months may bring a **talk about divorce** (a warning, never a decision) and then **a time apart** — the partner stays with their parents for some weeks and comes back — never a breakup or a divorce after moving in (session 8, [spec/life.md › When a warning is ignored](spec/life.md#when-a-warning-is-ignored)).
6. **While away** is off by default; the setting *Life goes on while I'm away* runs the life for the time away, capped at one game month.
