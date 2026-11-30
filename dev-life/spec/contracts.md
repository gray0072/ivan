# Dev Life — the contracts

Part of [SPEC.md](../SPEC.md), written in session 1 by the integrator ([plan.md › Rules](plan.md#rules-that-make-parallel-work-safe)). Everything the parallel tracks share: the files and their owners, the globals, the state, time, the events, the data formats, the effects, the save, the texts, the UI and drawing APIs, the fixtures, the sections of the shared files. **Frozen for a session**: a track that finds a contract wrong does not change it — it works around it with a `// CONTRACT:` note and says so in its report; the integrator changes this file between sessions. The code that already implements a contract is named in each part — read it, it is short.

Settled before the data (SPEC.md › Open questions): **money** is one currency in Swedish-kronor magnitudes, written as plain numbers with no currency sign (`3 420`); **PC parts** have real model names of the top brands; **the university** is a 4-year bachelor's with an optional 2-year master's.

## 1. Files, globals, owners

Plain scripts, not modules (docs/code-layout.md). **Each file declares exactly one global** (plus small helpers named below), a top-level `const` — or `let` for the state `S`. Names: `data/` tables in `UPPER_SNAKE`, modules in `PascalCase`, a UI module's name ends in `UI`/`Tab`/`View` when a sim or data name is taken. A new global name needs the integrator (collisions are silent across plain scripts). `index.html` lists every file below in this order, each with `?v=N`; tracks never add a `<script>` and never bump `?v=N`.

| File | Global | Owner (S = session, A–D = track) |
|---|---|---|
| `data/icons.js`, `core/icons.js` | `ICONS`, `Icons` | generated: `node tools/icons-build.js dev-life` (integrator runs it) |
| `constants.js` | many consts, in sections (§ 16) | sections' owners |
| `data/meters.js` | `METERS`, `ACTIVITIES`, `METER_IDS`, `ACTIVITY_IDS` | integrator |
| `data/eras.js` | `CHAPTERS`, `HISTORY`, `INFLATION` | integrator (chapters) → S4·B |
| `data/market.js` | `MARKET` | S3·A |
| `data/university.js` | `UNI` | S2·A |
| `data/skills.js` | `SKILLS`, `SKILL_IDS`, `SKILL_LEVEL_NAMES` · `SKILL_FIELDS` | integrator (the list, frozen ids) · S3·A (`SKILL_FIELDS`, its own section) |
| `data/jobs.js` | `COMPANY_KINDS`, `TITLES`, `OFFER_TEMPLATES`, `PERKS` | S3·A |
| `data/parts.js` | `PARTS`, `MACHINES`, `TYPICAL_PC`, `PRICE_SPIKES` | S3·B |
| `data/desk.js` | `DESK_ITEMS` | S3·B |
| `data/homes.js` | `HOMES` | S4·A |
| `data/events.js` | `EVENT_CARDS` | S2·B (student section), S4·B (other section) |
| `data/questions.js` | `QUESTIONS` | S3·A |
| `data/codex.js` | `CODEX` | S4·B |
| `data/glossary.js` | `GLOSSARY` | S2·B (uni, money, health section), S4·B (other section) |
| `data/goals.js` | `WHEEL`, `WHEEL_IDS`, `DREAMS`, `CHAPTER_GOALS`, `ACHIEVEMENTS` | integrator (wheel) → S4·B |
| `data/lang-ru.js`, `data/lang-sv.js` | `TEXT_RU`, `TEXT_SV` | sections' owners |
| `core/bus.js` | `Bus` | integrator |
| `core/rng.js` | `Rng` | integrator |
| `core/calendar.js` | `Cal` | integrator |
| `core/storage.js` | `KEYS`, `KEY_PREFIX`, `Store` | integrator → S5·B |
| `core/i18n.js` | `I18N`, `tr`, `fmtNum`, `fmtMoney`, `fmtDelta`, `fmtDate`, `fmtDateLong`, `fmtMonth`, `fmtTime`, `monthShort`, `weekdayShort`, `LANGS` | integrator |
| `core/audio.js` | `AudioEngine` | S5·D |
| `core/cursor.js` | — (self-starting) | integrator |
| `core/update.js` | `AppUpdate` | integrator (S7) |
| `sim/state.js` | `S`, `State` | integrator |
| `sim/clock.js` `routine.js` `meters.js` `body.js` `money.js` `skills.js` `events.js` `yearlog.js` `save.js` | `Clock` `Routine` `Meters` `Body` `Money` `Skills` `Events` `YearLog` `Save` | S1·A (body's illness/burnout S4·A, yearlog's closing S5·A, save hardened S5·B) |
| `sim/university.js` | `University` | S2·A |
| `sim/market.js` `career.js` `offers.js` | `Market` `Career` `Offers` | S3·A |
| `sim/computer.js` | `Computer` | S3·B |
| `sim/people.js` `home.js` `autopilot.js` | `People` `Home` `Autopilot` | S4·A |
| `data/cars.js` · `sim/garage.js` | `CARS` · `Garage` | session 8 (the 🚗 Garage: the cars, their upkeep and value) |
| `data/kids.js` · `sim/kids.js` | `KID_CHOICES`, `KID_GROUPS`, `KID_PATHS`, `KID_FIRST_YEAR`, `KID_FIELDS`, `KID_FIELD_BY`, `KID_FIELD_OTHER` · `Kids` | session 8 (the 🧸 Kids view: the choices by age, the growth, leaving home) |
| `data/neglect.js` · `sim/neglect.js` | `NEGLECT_AREAS` · `Neglect` | session 8 (When a warning is ignored: the areas, their warnings and consequences) |
| `sim/goals.js` `gallery.js` | `Goals` `Gallery` | S5·A |
| `sim/cheats.js` | `Cheats` | integrator |
| `art/palette.js` `hero.js` | `Palette` `HeroArt` | S1·B (hero's aging and clothes S4·D) |
| `art/rooms.js` · `art/homes.js` | `RoomsArt` · `HomesArt` | S1·B dorm → S2·C dorm + shared flat → S4·D the rest (art/homes.js: the homes after the student years, handed to `RoomsArt.register`) |
| `art/houses.js` · `art/cars.js` | `HousesArt` · `CarsArt` | session 8 (the terraced and the big house, built from their rooms with `HomesArt.kit` and handed to `RoomsArt.register`; the cars in a side view) |
| `art/furniture.js` `people.js` | `FurnitureArt` `PeopleArt` | S4·D |
| `art/pc-parts.js` `city.js` | `PartsArt` `CityArt` | S3·D |
| `art/flag-*.svg` | — | integrator (copied from `assets/`) |
| `render/scene.js` | `Scene` | S1·B → S2·C |
| `render/vignettes.js` · `render/vignettes-work.js` · `render/vignettes-home.js` | `Vignettes` · `VignettesWork` · `VignettesHome` | S2·C (student places) + S3·D (work and life places, in `render/vignettes-work.js`, handed to `Vignettes.register`) + the integrator (the family at home, a card's picture `family`, in `render/vignettes-home.js`) |
| `render/desk.js` `assembly.js` | `DeskView` `AssemblyView` | S4·C |
| `render/garage.js` | `GarageScene` | session 8 (the 🚗 Garage view's picture) |
| `render/photo.js` | `Photo` | S5·C |
| `ui/glossary.js` | `Glossary`, `trh` | integrator wrote `plain`/`html`/`trh` → S2·D |
| `ui/why.js` `card.js` `tabs.js` `hud.js` `routine.js` `start.js` `pause.js` `tabs/uni.js` `tabs/money.js` | `Why` `Cards` `Tabs` `HUD` `RoutineUI` `StartScreen` `PauseMenu` `UniTab` `MoneyTab` | S2·D |
| `ui/tabs/career.js` `tabs/learn.js` `offer-compare.js` `interview.js` `profile.js` `market-chart.js` | `CareerTab` `LearnTab` `OfferCompare` `InterviewUI` `Profile` `MarketChart` | S3·C |
| `ui/tabs/pc.js` `shop.js` `assembly.js` `codex.js` | `PcTab` `Shop` `AssemblyUI` `CodexUI` | S4·C |
| `ui/tabs/life.js` | `LifeTab` | S4·D (the 🏠 tab: people, home) |
| `ui/garage.js` | `GarageUI` | session 8 (the 🏠 tab's 🚗 Garage view) |
| `ui/kids.js` | `KidsUI` | session 8 (the 🏠 tab's 🧸 Kids view) |
| `ui/tabs/goals.js` `birthday.js` `memoir.js` `gallery.js` | `GoalsTab` `Birthday` `Memoir` `GalleryUI` | S5·C |
| `ui/sounds.js` | `Sounds` | S5·D |
| `game.js` | `Game` | integrator |
| `tools/sim-files.js` | (Node module) | integrator → S1·A |
| `tools/fixtures/*.js`, `tools/fixtures-check.js` | `FIXTURES` (on `globalThis`) | integrator → S3·A (`make-fixtures.js` generates them) |
| `tools/life-bot.js` `save-check.js` | — | S1·A (save-check S5·B) |
| `tools/terms-check.js` · `make-fixtures.js` · `parts-check.js` · `balance-report.js` | — | S2·B · S3·A · S3·B · S6·A |
| `tools/play-check.js` · `saves-browser.js` · `device-check.js` · `sound-check.js` · `showcase-slides.js` (browser steps files for `tools/cdp.js`) | — | integrator · S5·B · S6·C · S5·D · S7 |

Every stub already holds its header (what it does, its owner, its contract part) and the API it will offer. **A file is written only by its owner**; everything else is read-only for a track.

## 2. The ground rules of the code

- **sim/ never touches the DOM, the canvas, audio or `tr()`**, and never reads the settings: it changes `S`, emits `Bus` events and returns data. Everything in `constants.js`, `data/`, `core/bus|rng|calendar|storage.js` and `sim/` runs in Node (§ 14). A sim file may use `Cal`, `Rng`, `Bus`, `Store` (only `save.js`, `yearlog.js`, `gallery.js`) and the data tables.
- **render/ and ui/ never write `S`** — they read it and call sim functions to act (`Events.choose`, `Routine.set` …). The one exception is `S.ui` (where the player was), written by the screens.
- **The sim works on the global `S`** (the repo's style). Functions take no state argument; a pure preview takes explicit inputs (`Routine.preview(plans)`). The bot and the fixtures set `S = …` and call the same functions.
- **Randomness (core/rng.js):** every random choice of the sim goes through `Rng.float / int / range / chance / pick / weighted / normal / shuffle`, which read and advance `S.rng` (a uint32 in the state, mulberry32). **`Math.random()` never appears in sim/.** render/ and ui/ never call those (a drawing would change the life): they use `Rng.stream(seed)`, an independent generator — seed it from ids and days (`Rng.stream(Rng.hash('weather', day))`) so a picture is the same every time. `Rng.hash(...)` is FNV-1a 32-bit. The same seed and the same inputs must give the same life (the bot runs twice and compares).
- **Real time stays out of the sim.** `Date.now()` is used only by game.js (the seed of a new life), the save envelope's `savedAt` and the tab lock.
- **Constants:** every tuning number in `constants.js` (§ 16), in the owner's section; data tables in `data/`. A purely visual constant (a colour, a sprite size) may stay in its art/render module.
- **Headers:** every file starts with a comment: what it is, who uses it, its owner. LF line endings, no inline scripts or styles, every visible text through `tr()`.

## 3. Time

Implemented in `core/calendar.js` (`Cal`), `sim/state.js`, `game.js`.

- **`S.hour`** — whole game hours since **2010-01-01 00:00** (an integer; 1 Sep 2010 08:00 = 5840). No time zones, no daylight saving, no JS `Date`. **`S.frac`** 0..1 is the screen's minute inside the hour (written by game.js, saved, never read by the sim).
- **The step is one hour.** `Clock.step()` runs the hour `[S.hour, S.hour + 1)` and then increments `S.hour`. The order inside a step is fixed: routine (the hour's activities, `Routine.hourComp(hour)` → `[[act, frac, hoursBefore, until]]`) → meters → body → money → skills → university / career → people → events → goals → year log. At `S.hour % 24 === 0` the day's work runs before the hour (daily effects, then `day`); on Monday 00:00 the week's; on the 1st 00:00 the month's (the old month closes first); on the hero's birthday 00:00 the birthday's.
- **The modules' hooks:** each hour, once per activity of the hour, `X.hour(act, frac)` (frac = the activity's share of the hour, 0.25..1) of University and Career; at midnight after the core's daily effects `X.day()` of University, Career, People, Home, Computer, Market; on Monday `X.week()` of People and Career; on the 1st after the core's month `X.month()` of Market, University, Career, People, Home, Computer, Goals; on the birthday `Goals.birthday()`; each hour after the activities `People.hour()`, then the cards, then `Goals.hour()`. A module joins by having the function (a stub `{}` is skipped) — sim/clock.js's header.
- **`S.now` is the hour on the clock.** After the step `S.hour` moves on and `Clock.now()` sets `S.now` for **the hour the clock is in** (`S.hour`: the hour the screen's time shows, the next to be stepped) — the activity that fills most of it, `Routine.place(act)`, `Routine.vignette(act)` for an `'out'` one (never null), `Routine.detail(act)`, `until` (the hour its block ends) and `trip` (a vacation's place, `Routine.trip()`, else null; on a trip away every hour is `'out'` at `TRIP_VIGNETTE[place]`). An exam or the thesis' defence that hour comes first (`University.nowAt(hour)` → `{ act: 'classes', vignette: 'exam', detail: subject | null }`). `Clock.ensure()` (a new or loaded life) and the routine's setters (`set`, `preset`, `choose`, `special`) run `Clock.now()` too, so the HUD's *now* line and the scene always show what the clock shows; `activity` is emitted when `S.now.act` changes.
- **Days:** `Cal.dayOfHour(h)`, `Cal.date(day)` → `{ y, m, d, dow, doy }`, weeks start on **Monday (dow 0)**, `Cal.isWeekend(day)` (dow 5, 6). `Cal.at(hour)` adds `h` and `day`. `Cal.hourOf(y, m, d, h)`, `Cal.parse('2014-06' | '2022-11-30')`, `Cal.ym(hour)` → `'2016-03'`, `Cal.monthIndex(hour)` (0 = Jan 2010), `Cal.yearF(hour)` (2016.2, for curves), `Cal.season(m)`, `Cal.age(born, hour)`, `Cal.birthday(born, n)`.
- **Dates in data/** are strings: `'YYYY'`, `'YYYY-MM'`, `'YYYY-MM-DD'`; `from` is inclusive from its first day, `to` inclusive to its last day.
- **The start:** `START_DATE` = 1 Sep 2010 08:00, the hero 18 (`DEFAULT_BIRTH` **30 August 1992**: 18 two days before the first day; the start screen accepts any birth date 1991-09-02 … 1992-09-01, which keeps 18 on the first day). The story ends on the **50th birthday** (`STORY_END_AGE`): 30 August 2042 by default, from September 2041 to 1 September 2042 for another birth date.
- **Speeds** (`constants.js › time`): `DAY_SECONDS = [0, 16, 8, 3.2]` real seconds per game day for ⏸ ▶ ▶▶ ▶▶▶ at the pace 1×; the **Game pace** setting (`GAME_PACES` 1 / 2 / 4 / 8, `Game.pace()`) divides them (8× is the old [0, 2, 1, 0.4]). game.js turns real seconds into `S.frac` and calls `Clock.advance(whole hours)`; `Clock.advance` stops early when a card that pauses opens and returns the hours done. ⏭ (`Game.skip()`) steps whole days a frame (`SKIP_HOURS_PER_FRAME`, at most `SKIP_FRAME_MS` of real time) until a card opens or `SKIP_MAX_HOURS` pass. **A card pauses the time and, once answered, the time runs on at the speed it had** (SPEC.md › Time and length); a speed the player picks while the card is open (⏸ too) wins.
- **Chapters:** `S.chapter` 1..7 by `CHAPTERS[n].from/to` (data/eras.js); the clock emits `chapter` when it changes.

## 4. The state `S`

The one source: `sim/state.js` → `State.newLife(opts)`; read it — the comments give every field's meaning and unit. Plain JSON only (no class instances, no `undefined`, no functions, no `Infinity`), so a save is `JSON.stringify(S)`. Ids, never translated text. Top level:

```js
{
  v: 1, seed, rng,                       // rng: the uint32 state of Rng (§ 2)
  difficulty: 'easy' | 'medium' | 'hard', difficultyLog: [{ from: hour, level }], cheated: false, start: 'freshman',
  startedAt,                             // ms, the real time the player began the life (0: a bot, an old save) — the cloud merge
  hour, frac, chapter,                   // § 3
  hero:    { name, born: { y, m, d }, look: { body: 'a'|'b', skin: 0..4, hair: 'short'|'long'|…, hairColor: 0..5, eyes, beard }, heightCm, weightKg, glasses },
  meters:  { energy, rest, fitness, health, back, mood, calm, spark, friends, love },   // 0..100; love null without a partner
  body:    { sleepDebt, burnout, lessonUntil, illness: null | { id, from, until, treated }, sickDaysYear, sports: { kind: { since, hoursYear } }, checkup },
  calc:    { focus, weightBand, burnoutHot, weekly: { meterId: per week } },   // derived each hour, for the screens
  now:     { act, until: hour, place: 'home' | 'out', vignette: id | null, detail: subject / skill / sport kind | null },   // the hour on the clock (§ 3)
  routine: { plans: { weekday: { activityId: hours }, weekend: {…} }, choices: { method, uniShare, sport, hobby, side, skip, overtime: { weekday, weekend } },
             preset, own: [null, null], special: null | { kind, from, until, place? (a vacation's: 'sea' | 'cabin' | 'home'), paid?, unpaid?, missed? } },
  money:   { cash, savings, fund, priceIndex, fixed: [{ id, kind, amount, ref }], month: { ym, in: { line: kr }, out: {…} },
             history: [{ ym, in, out, cash, worth }] (≤ 24), installments, mortgage, tight, shared, gifts,
             fundIn, fundLog: [{ ym, kr, pct }] (≤ FUND_LOG_MAX) },   // worth = Money.worth(): cash + savings + fund + Home.homesValue() (every home owned) + Garage.worth() (the cars at their value) − the mortgage, the missed payments (home.bank.owed) and the installments left; fundIn (what was put into the fund, less the share taken out) and fundLog (the market's month) added by Money.ensure()
  skills:  { skillId: { lvl: 0..10, xp, best, used: hour | null } },
  learn:   { focus: [skillId], owned: {}, certificates: [], bootcamp },   // focus: the skills in focus (session 8; was queue + routine.choices.learn)
  uni:     { status, degree, year, term, phase, subjects: [{ id, progress, attendance, grade, tries }], debts, grades, avg,
             stipend: { level: 'none'|'social'|'base'|'increased'|'named', until }, background, parentsHelp, job, clubs,
             electives, projects, thesis, internship, exchange, contest, diploma,
             exams, session, sessions, today, master, leave, paper, eve, repeat, dropped, back },   // the last row: session 2 (below)
  job:     null | offer (§ 9) + { performance: 0..100, since, nextReview },
  career:  { history: [{ title, kind, company, from, to, why }], reputation: 0..100, portfolio: [{ kind, id, hour }], talks,
             openToOffers, offers: [offer], interview, raiseAsked, side, unemployed,
             filter: 'all'|'pay'|'hours'|'commute'|'remote'|'growth', filtered: [offer + { filtered: { id, offer, job } }],
             board: null | { ym, at, until, list: [offer + { applied }] } },   // the last row: sim/career.js › ensure (spec/career.md › The 💼 Offers view)
  market:  { demand: { skillId: 0.5..2 }, juniors, shocks, news },
  home:    { id, since, comfort, furniture: [ids], food: { fast, cook, canteen, delivery } (shares, sum 1), coffee, helpers: [ids],
             commute: { dist, means }, abroad, owned: [{ id, since, paid, loan, let }] (every home owned: the one lived in when bought and the ones
             kept, sim/home.js › ensure; the one mortgage's part of each = principal × loan / Σ loan; `let` — session 8 — null or a
             home kept rented out: { rent (kr a month, set when the tenant moves in and every January), from (the hour the tenant
             comes), in (they live there), until (the hour they leave after Ask the tenant to leave) | null }),
             cars: [{ id (data/cars.js), since, paid }] (session 8, sim/garage.js › ensure: at most CARS_MAX, [0] the hero's, [1] the
             partner's; an old save's helper 'car' becomes { id: 'used-small' }; helpers no longer hold 'car'),
             bank: null | { owed, since, warned } (mortgage payments missed: the bank's letters, then its sale — sim/home.js › missed) },
  computer:{ machines: [{ id, model, kind, origin, since, built, parts: { slot: id | [ids] }, wear: { partId: 0..1 }, broke: { partId: hour } (when a part broke, sim/computer.js), perf }],
             main, orders, boxes, assembly, backup: 'none'|'external'|'nas'|'cloud', ups, mining },
  desk:    { items: { desk, chair, monitor, arm, keyboard, mouse, lamp, headphones, webcam }, extras: [ids] },
  people:  { partner: null | { name, look, stage, since, met, job: { field, salary, hours } }, kids: [{ id, name, born, look, bond,
             grow: { learn, well } (0..100), pick: { care, school, tutor, club } (data/kids.js option ids), talent (± KID_TALENT),
             left: null | { at, path (KID_PATHS id), field (KID_FIELDS id), help: null | 'car' | 'monthly' | 'gift' | 'self', until } }]
             (the last two rows: session 8, sim/kids.js › ensure),
             friends: [{ id, name, bond, since }], parents: { helped, needs }, pet, looking, mentor },
  events:  { open: instance | null, queue: [instance], later: [{ card, at, from }], seen: { cardId: n }, last: { cardId: hour }, feed: [entry] },
  autopilot: { on, rules: [] },
  neglect: { areas: { areaId: { step: 'ok'|'low'|'warned'|'after'|'rest', since, weeks, hints, ignored, warn, next, grace, good,
             way, kid, cons: null | { kind, from, until, … } } }, habits: [{ id, until, day }], kept: { meter: a day },
             times: { areaId: n }, seen },   // session 8, sim/neglect.js › ensure
             // (When a warning is ignored; the partner away for a time apart: people.partner.away = null | { from, until })
  goals:   { dreams: [ids] (3), dreamsSetChapter, chapter: { n, career, health, life }, stars, dreamsDone, achievements, album, wheel: { wheelId: 0..10 }, records },
  log:     { from, hours: { activityId: h }, money: { in, out, kids? (KID_LINES' sum, session 8) }, sick, cards, months },   // this year only (§ 11)
  flags: {}, ui: { tab, dict, shop }, nextId
}
```

- **Machine parts** use slots `cpu, board, ram: [ids], storage: [ids], gpu, psu, case, cooler, fans: [ids], screen` (a laptop's own screen). `perf = { build, multi, load, gfx, quiet }` is cached by `Computer` against the year's need, **1 = enough**; until S3·B, the numbers written by `State` / the fixtures stand.
- **Added in session 2** (each by its module's `ensure()`; `State.newLife` takes them in with the next state version): `S.routine.choices.skip` (hours of classes skipped a weekday) and `.overtime` (`{ weekday, weekend }`: hours of work above the core) — the plans' `classes` / `work` are derived from them, so the timetable and the job can change without losing the player's choice (`Routine.ensure`). `S.uni` (`University.ensure`): `exams [{ subject, at, try, kind: 'exam'|'retake'|'debt', eve }]`, `session` (the running one: `{ id, exams, failed, postponed, restMin, lost }`), `sessions` (past ones, ≤ `UNI_SESSIONS_KEPT`), `today` (the day's `{ classes, study, work }`), `master` (`{ mode, pending, from }`), `leave` (`{ until }`), `paper` (the hour of a published student paper), `eve` (`{ subject, hour }`), `repeat` (`{ year, until }`), `dropped` (`{ year, hour }`), later `back` (`{ mode: 'full'|'evening', at }`: a return to the bachelor's waiting for its term start); every subject gets `run` and `session`; `S.uni.job` is `{ id, mode: 'term'|'summer'|'intern'|'parttime', hours, since, worked }`. `S.events.later[]` carry `from` (`'roll'|'script'|'fx'`, kept by the instance); `S.log.cards` holds `'cardId:choiceId'`. Flags: `contestFinal`, `internshipOffer`, `helpdeskRef`, `companyLaptop`, `abroadSemester` (University); `earplugs`, `crush`, `contestTeam`, `internshipLead`, `maxStartup`, `thermos` (the student cards; their readers are the owners named in § 17).
- **New fields:** a track that needs one adds it in its own module (an `ensure()` run by its first function: `S.uni.exchange = S.uni.exchange || null`) under the key its area owns, marks it `// CONTRACT:` and reports it; the integrator moves it into `newLife` between sessions. Never rename or remove a field.
- `State.id(prefix)` → `'c12'` (instances, offers, machines); `State.age()`; `State.clone()`.

## 5. Meters, activities, skills, the wheel

Ids are frozen (`data/meters.js`, `data/skills.js`, `data/goals.js`):

- **Meters:** `energy rest fitness health back mood calm spark friends love kids` — `kids` is not in `S.meters`: it is each child's `bond`, the HUD shows the lowest. Colour bands ≥ 70 / 40–69 / 20–39 / < 20.
- **Activities** (the routine's keys, hours a day, 0.5 steps, **each plan sums to 24**): `sleep classes work commute study side sport family friends hobby chores`. `classes`, `work`, `commute`, `chores` are fixed by the situation (grey); `classes` set below the timetable is skipping. `work` is any job, the student job included. `place: 'home'` activities happen in the room `room` of the home's layout; `'out'` ones in a vignette (`S.now.vignette`), **always named by the sim**: `Routine.vignette(act)` — `ACT_VIGNETTE` by the activity (classes in a session: `exam`; a student's friends: `campus-cafe`), the sport by `SPORT_VIGNETTE`, a student job by `UNI_JOB_VIGNETTE` (constants.js › sim · clock and routine); the scene never picks a place itself.
- **Skills:** `fund web backend mobile db devops data gamedev security hardware ai english comm lead product`; level 0..10 with `xp` inside the level, `SKILL_LEVEL_NAMES[lvl]` the plain name. `ai` opens on 2022-11-30.
- **The wheel:** `career money health mind love friends growth home`, each 0..10.

## 6. Money

- **Whole kronor**, Swedish magnitudes (SPEC.md › Settings › Money), shown with `fmtMoney(n)` → `48 200` (no-break space, no sign; the UI adds a small 🪙 where it helps) and `fmtDelta(n)` → `+26 400` / `−120`. No decimals anywhere in the state. Sizes for scale (2010 money): the dorm 3 000 a month, parents' help 4 500 (*Modest*; *Generous* 7 000, *None* 0; −500 each study year), the base stipend 1 500, the starting savings 6 000, food for one 1 500–2 600, the first PC ≈ 9 000 (2011).
- **Salaries are before tax** where the player compares them: an offer's and `S.job`'s `salary`, the partner's `job.salary`. The account receives the amount **after tax**, by one simple tax curve in `constants.js › sim · money` (S1·A, `Money.net(gross)`: ≈ 76 % up to about 50 000, less above — a junior's 32 000 → ≈ 24 500). `S.money.month.in.salary`, the feed's *Salary +{n}* and every money chart are after tax. Stipends, parents' help and student jobs' pay are as received.
- **Two kinds of price.** Prices of living (`rent`, food, subscriptions, salaries' bases, fx `money`) are written in **2010 money** and multiplied by `S.money.priceIndex` when applied (`Money.price(kr2010)`). **Parts and desk items** carry their **nominal** price curve of the real shop (`price: [[year, kr], …]`) and are not inflated.
- Income lines (`S.money.month.in` keys): `salary stipend parents job freelance side partner interest bonus gift benefit severance sale rental` (`rental`: a tenant's rent after the tax and the upkeep, session 8); expense lines (`out`): `rent home utilities food transport phone internet sub course kids pet insurance mortgage installment repay purchase fun books vacation doctor` (`repay`: the mortgage paid back early) — or the id of a fixed line (`car`: the cars' upkeep, one fixed line of kind `car`, sim/garage.js; the kids' lines of kind `kids` — `kids` (clothes and things, sim/people.js), `kindergarten`, `nanny`, `school`, `tutor`, `hobbies`, `kid-help` (sim/kids.js; `KID_LINES`, their sum a year in `S.log.money.kids`) — each named by its id in the 💰 tab). A new line id is fine; the 💰 tab shows unknown ones under "Other".
- Money never goes below 0 (`Money.spend` refuses and sets `tight`).

## 7. Conditions

Used by cards (`when.if`, `choices[].needs`), homes (`needs`), goals (`test`). A list of triples, all must hold:

```js
[['uni.status', '==', 'studying'], ['meters.friends', '<', 60], ['$age', '>=', 20], ['$has', 'partner'], ['$skill.backend', '>=', 4]]
```

- **Left side:** a dotted path into `S` (`'money.cash'`, `'people.kids.length'`) or a derived value: `$age $year $month $dow $hourOfDay $chapter $student $employed $title $focus $worth $monthIncome $skill.<id> $kids $youngestAge $expecting $partnerStage $homeKind $tenant` (`$tenant`: a home of the hero's rented out with the tenant living there, session 8), and `$has` with `partner kids pet car backup ups diploma master desktop mac`.
- **Ops:** `== != < <= > >= in` (right side a list) `!in`; `['$has', 'x']` and `['$not', 'x']` take one argument (`$has` also `laptop`: the computer in use goes with the hero).
- **Owned things:** `['$owns', id, …]` — the hero has one of them (a desk item on the desk, in the extras or kept at home, furniture, a home helper); `['$ownsNone', id, …]` — none of them.
- **Any-of:** `['$any', [cond], [cond], …]`.
- `Events.test(conds)` (S1·A) evaluates them; an unknown `$name` is false and logged once (`console.warn`), never a crash.

## 8. Effects (`fx`) and passive effects (`mods`)

**`fx`** — a one-time change, applied by `Events.apply(fx, why)` (S1·A); every module that changes the life for a reason uses it, so the card, the Why? sheet and the feed show the same numbers:

```js
fx: {
  energy: -10, mood: 5, friends: 8,      // any meter id: points, clamped 0..100 (love: no-op without a partner)
  kids: 5,                               // every child's bond
  money: -800,                           // kr in 2010 money (× priceIndex); moneyNow: -800 is as it is
  xp: { fund: 40, comm: 20 },            // skill XP
  subject: { calculus: 10 },             // university subjects' progress (points)
  perf: 5, rep: 2, weightKg: 0.5, burnout: -20, sleepDebt: -2,
  hours: 4,                              // free hours this takes (taken from hobby, then friends, then sleep)
  flag: { firstPc: true },
  queue: [{ card: 'max-job-offer', days: 14 }],   // a card later (S.events.later)
  codex: 'backups', term: 'stipend', achieve: 'backup-saved',
  illness: 'cold', special: { kind: 'sick', days: 3 },   // a vacation: { kind: 'vacation', days: 7, place: 'sea' | 'cabin' }
  feed: ['Max liked the gift', {}],      // an extra Life feed line (English key, params)
  open: 'shop:keyboard',                 // after the card the UI opens a place: emits `open` (§ 10); 'tab:<id>', 'dict:<term>',
                                         // 'codex:<id>', 'life:<view>' (the 🏠 tab on a view: 'life:kids', session 8)
  deskBroke: 'keyboard',                 // the desk item in that slot breaks: to the bin, the slot empty
  loses: 'laptop',                       // the laptop in use is gone (a company laptop: the job replaces it, perf −)
  gets: 'cat-bed',                       // a desk item, furniture or home helper the card has paid for
  commute: 'transit',                    // the way to work until the next move
  startup: 'sell',                       // the answer to a buyer of the hero's startup: 'sell' | 'keep' (Career.startupAnswer)
  neglect: 'back:exercises'              // a warning's fix or a consequence's way back: 'area:what' (Neglect.act, Neglect.ACTS; session 8)
}
```

- On a card the effects are **shown before the choice**: meters as ▲▲ / ▲ / ▼ / ▼▼ by size (`|d| ≥ FX_BIG` → double, constants.js › ui), money as a number, XP as the skill's icon with +, `hours` as time. **`odds`** are uncertain outcomes: `[{ p: 0.3, fx: {…}, text: 'Max mentions a job at his company.' }]` shown as "?" with a chance word — *likely* (p ≥ 0.7), *maybe* (0.35–0.69), *a long shot* (< 0.35). The sim rolls them with `Rng.chance(p)` when the choice is made, each independently.
- **`mods`** — what something does **while it is there** (a desk item, a home, a perk, a job's office), summed by the sim each hour or day:

```js
mods: { day: { back: 0.3, mood: 0.1 },   // meter points a day (desk items: a day at the desk)
        focus: 0.05,                     // + to the Focus multiplier at home (not the classes: Meters.focus('away'))
        learn: 0.05, side: 0.1,          // + to learning / side-project speed
        choresH: -0.3, commuteH: -0.2,   // hours a day
        noise: -1, comfort: 5, fitnessAtWork: 0.1 }
```

## 9. Data formats

Each `data/*.js` file's header gives its entry format; the formats there **are the contract**. In short:

- **`CHAPTERS`** `{ n, id, name, from, to, goals: { career, health, life } }` · **`HISTORY`** `{ id, at, forecast, card, market: { skill: +0.15 }, prices: { gpu: 1.6 }, until, opens, remote }` · **`INFLATION`** `{ year: rate }`.
- **`MARKET`** `{ demand: { skill: [[year, value], …] }, juniors: [[year, value]], shocks: [{ id, from, months, all, skills, layoffs }], forecastFrom }` — linear between keyframes, the last held.
- **`UNI`** `{ calendar: [{ phase, term, from: 'MM-DD', to }], years: { n: { classesH, subjects, electives, project } }, subjects: { id: { name, skills: { skill: share }, session: 'jan'|'jun', hardness, elective } }, stipend, jobs, clubs, thesisTopics }` — first-year ids `prog-basics calculus discrete architecture english` are written.
- **`SKILLS`** `{ id, group: 'base'|'tech'|'soft', icon, name, opens, rusts, stack: [[year, 'React']] }`.
- **`COMPANY_KINDS`** ids `agency product startup enterprise bigtech gamedev gov ailab own` · **`TITLES`** ids `intern junior middle senior lead architect staff manager head cto freelancer founder teacher` · **`OFFER_TEMPLATES`**, **`PERKS`** (ids `gym canteen insurance parental fourday equity learning conference`).
- **`PARTS`** `{ id, kind, name (real model name, never through tr()), brand, from, to, price: [[year, kr]] (nominal), tier, codex, …kind fields }`, kinds `cpu board ram storage gpu psu case cooler fans monitor keyboard mouse headset webcam mic ups backup router screen` · **`MACHINES`** (ready laptops, Macs, shop builds; `name` through tr()) · **`TYPICAL_PC`** · **`PRICE_SPIKES`**.
- **`DESK_ITEMS`** `{ id, slot, name, from, to, price, tier, mods, art, hidden }` (`hidden`: never in the shop — the ceiling light a life starts with), slots `desk chair monitor arm keyboard mouse lamp headphones webcam` (+ `extras`: plants, shelf, whiteboard, panels, rug, decor).
- **`HOMES`** `{ id, name, from, to, needs, rent (2010 money), buy, rooms: [room kinds], space, door, dist, shared, mods, art }`, room kinds `bed desk kitchen living kids study garden`, dist `campus centre inner suburb out`.
- **`KID_CHOICES`** (session 8) `{ care | school | tutor | club: { ages: [from, to), options: [{ id, name, icon, ages?, kr (2010 money a month), learn, well, colds?, choresH?, day?, you? }] } }` (the first option the default), **`KID_PATHS`** `[{ id, min (Learning), name }]`, **`KID_FIRST_YEAR`** `[{ min (Wellbeing), text }]`, **`KID_FIELDS`** `{ id: name }` — data/kids.js's header. **`ACHIEVEMENTS`**' `by: 'kids'` is given by sim/kids.js (*Raised a child*).
- **`EVENT_CARDS`** — below. **`QUESTIONS`** `{ id, skill, levels: [min, max], from, to, q, a: [..], right, why }`.
- **`CODEX`** `{ id: { kind, part, from, art, terms, en: { title, what, analogy, numbers, history, tip }, ru, sv } }` and **`GLOSSARY`** `{ id: { group, from, codex, related, en: { name, short, long, example }, ru: { name, real, … }, sv } }` carry their three languages inside (long texts), **not** the language tables.
- **`WHEEL`**, **`DREAMS`** (ids `lead35 home family marathon dream-pc cushion talk app abroad teach freedom no-burnout`), **`CHAPTER_GOALS`**, **`ACHIEVEMENTS`**.

### Event cards

```js
{ id: 'max-birthday', kind: 'invite', tags: ['student'], art: 'party', pause: 'important',
  title: "Max's birthday", text: 'Max invites you to his [[dorm|dorm]] party on Saturday.',
  when: { from: '2010-09', to: '2014-06', on: 'day', dow: [5], hours: [18, 21], if: [['$student', '==', true]],
          chance: 0.004, cooldownDays: 300, once: false, weight: 1 },
  wait: 3, ignore: 'skip',
  params: { gift: ['int', 150, 300] },
  choices: [
    { id: 'go', label: 'Go to the party', fx: { friends: 8, mood: 4, money: -200, rest: -4 },
      odds: [{ p: 0.3, fx: { queue: [{ card: 'max-job-tip', days: 20 }] }, text: 'Max may mention a job at his company.' }], auto: true },
    { id: 'gift', label: 'Send a gift', fx: { friends: 3, money: '-{gift}' } },
    { id: 'skip', label: 'Stay home', fx: { friends: -2 } } ] }
```

- `pause`: `'always'` (a real decision), `'important'` (pauses on the *Important only* setting), `'never'` (waits in the feed `wait` days, then the autopilot or `ignore` answers; its one Life feed line comes when it comes and takes the answer — § 10). A card with neither `chance` nor `at` is never rolled: it only comes queued (`fx.queue`) or offered (`Events.offer(id, params)` — a hook may pass params: `examEve` gives `{ subject }`). `on` is a hook the sim fires: `day` (default) `week` `month` `birthday` `examEve` `session` `graduation` `jobStart` `review` `move` …; a scripted card uses `at: 'YYYY-MM-DD'`.
- `line` (session 8): the money line the card's fx `money` goes to (`kid-uni`: `kid-help`), else `fun` (out) / `gift` (in).
- `params` are rolled when the card comes (`['int', a, b]`, `['range', a, b]`, `['pick', [..]]`, `['kid', i]` — the name of the hero's i-th child, 0 the oldest) and kept in the instance; texts use them as `{gift}`, fx values as the string `'-{gift}'`.
- A choice whose `needs` fail is shown greyed out with its `why`; with `hide: true` it is not shown at all — twins that offer what fits (*Buy noise-cancelling headphones* / *Put on your noise-cancelling headphones*).
- **An instance** (in `S.events.open / queue`): `{ iid: 'c12', id, at: hour, params: {…}, from: 'roll' | 'script' | 'fx' | 'cheat' }` — what a save keeps; the card looks the same after a reload.
- `title`, `text`, `label`, `odds[].text` go through `tr()` and live in the `events` sections of the language tables; `[[term]]` marks are allowed in `title`/`text`, never in `label` (spec/words.md).
- `art` — the picture at the card's top: a vignette id (§ 13) or a card picture `dorm`, `party`; an id not drawn yet (`cafe`, `park`, `train` until S3·D) gets the neutral stand-in, no `art` the kind's icon.
- An fx key may be a param: `subject: { '{subject}': 10 }` — `Events.resolve` fills keys as well as values; `University.addProgress` takes a `'{subject}'` left unresolved (a card offered without it) as the exam's eve subject, else the open subject with the least progress.
- A UI-made card (an exam, the comparison, a review) uses the same look through `Cards.open(spec)` (§ 12).

### Offers

An offer (rolled by `Offers.roll()`, kept in `S.career.offers`, copied into `S.job` when taken — see the fixtures):

```js
{ id: 'o31', tpl: 'product-junior-web', kind: 'product', company: 'Lumen Apps', title: 'junior',
  salary: 34700,                        // a month BEFORE tax, this year's money (spec/career.md › Salaries)
  hours: 8, overtime: 'none'|'sometimes'|'often'|'crunch', overtimePaid: false,
  where: 'office'|'hybrid'|'remote', officeDays: 5, dist: 'inner', abroad: false,
  stack: [{ skill: 'web', min: 3 }], nice: ['devops'],
  equipment: { kind: 'byod'|'laptop'|'desktop', tier: 'weak'|'good'|'top'|null, minRamGB, model },
  stress: 0.4, growth: 0.6, novelty: 0.5, stability: 0.85,   // 0..1
  perks: ['canteen'], team: 'friendly'|'tense'|'distributed', needs: { diploma, master, english }, expires: hour | null }
```

Company names are proper names (not translated), from a list in `data/jobs.js`. `S.job` adds `lockdown` (true while the pandemic keeps an office or hybrid job at home, `sim/career.js`; `where` is then `'remote'`, and the company decides at HISTORY `hybrid` whether it comes back as hybrid). An offer's `source` is `'roll' | 'recruiter' | 'cheat' | 'internship' | 'max' | 'board'` (applied for from the vacancies board); a vacancy of `S.career.board` is an offer object with the id `'b<yyyymm>-<n>'` and `applied`, rolled from its own seeded stream (`S.rng` untouched); an offer the filter held back sits in `S.career.filtered` with `filtered` (the reason) until it is opened (`Offers.unfilter`) or expires.

## 10. Events of the Bus

`Bus.on(type, fn)` → an unsubscribe function, `fn(data, type)`; `Bus.on('*', …)` hears all; `Bus.emit(type, data)`; `Bus.mute(true/false)` (nested) silences a fast-forward; `Bus.clear()`. Payloads are plain data with ids, never text. Emitters below; listeners: `ui/sounds.js`, `ui/hud.js` (banners, pop-ups), `render/scene.js`, `game.js` (pauses, autosave), the tools.

| Event | Payload | From |
|---|---|---|
| `lifeStart` | `{ hour }` | game.js, the bot |
| `hour` | `{ hour }` | Clock |
| `activity` | `{ act, prev, until, place, vignette }` | Clock (when `S.now.act` changes: after a step, a load, a plan's change — § 3) |
| `day` · `week` · `month` | `{ day, dow }` · `{ day }` · `{ ym }` (the month that began) | Clock |
| `birthday` | `{ age }` | Clock |
| `chapter` | `{ n }` | Clock |
| `pop` | `{ kind: 'meter'|'money'|'skill', id, sign: 1 | -1 }` | Clock (at most one per kind an hour: the scene's icons over the hero) |
| `meterLow` | `{ meter, value }` | Meters (crossing below 20) |
| `money` | `{ line, kr, cash }` | Money (every add / spend) |
| `payday` | `{ lines: { salary: kr, … } }` | Money (the coins into the jar) |
| `tight` | `{ on }` | Money |
| `skillUp` · `skillRust` | `{ skill, level }` | Skills |
| `cardOpen` | `{ iid, id, pause: 'always'|'important'|'never' }` | Events |
| `cardDone` | `{ iid, id, choice, auto }` | Events |
| `feed` | `{ entry }` | Events |
| `open` | `{ what: 'shop'|'tab'|'codex'|'dict', arg }` | Events (fx.open) |
| `exam` · `stipend` · `graduation` | `{ subject, grade, try }` · `{ level }` · `{ honours }` | University |
| `examNext` | `{ subject, at, try }` | University (the eve of an exam: the exam card's sit / postpone) |
| `unlock` | `{ kind: 'term'|'codex'|'achieve', id }` | Events (fx `term`, `codex`, `achieve`; the UI keeps the collections across lives — game.js: `Glossary.met`) |
| `offer` · `jobStart` · `review` · `promotion` · `jobLost` | `{ offer }` · `{ offer }` · `{ result, raise, bonus, perf, promotion: [title ids] or null }` · `{ title }` · `{ why }` | Offers, Career (game.js: an offer's card by the auto-pause, the 💼 tab on a promotion) |
| `interview` | `{ offer: id, hired }` | Offers (an interview's result) |
| `market` | `{ news }` (a S.market.news entry) | Market |
| `illness` · `recovered` · `burnout` | `{ id }` · `{ id }` · `{}` | Body |
| `purchase` · `delivery` · `boot` | `{ kind, id, kr }` · `{ box }` · `{ ok, post }` | Computer, Money (game.js: a banner on `delivery`) |
| `breakdown` · `pcShutdown` | `{ machine, part, kind }` · `{ machine }` | Computer (a part broke; the PC turned itself off: the mishap cards, the sounds) |
| `move` · `partner` · `kid` · `pet` | `{ home }` · `{ stage }` (null: ended kindly) · `{ id }` · `{ kind }` | Home.move, People (the stages, a birth, an adoption) |
| `goal` · `dream` · `achievement` | `{ id, kind }` · `{ id }` · `{ id }` | Goals |
| `save` · `saveFailed` | `{ slot }` · `{ why: 'quota'|'blocked'|'locked' }` (`locked`: another tab holds the life, § 11) | Save |
| `saveSqueezed` | `{ what: 'bday'|'log'|'gallery' }` (room made on a full device: game.js shows a banner) | Save |
| `speed` | `{ speed, skip }` (`skip: true` while ⏭ runs) | game.js |
| `cheat` | `{ text, params }` (an English key and its params: the banner's numbers and ids) | Cheats |

Every event of the table is emitted as built (session 6): `move` by `Home.move`, `partner` · `kid` · `pet` by People, `goal` · `dream` · `achievement` by Goals, `interview`, `breakdown` and `pcShutdown` included; `ui/sounds.js` hears them. A new event: emit it, mark `// CONTRACT:` and report it.

**The Life feed** — `S.events.feed`, newest last, at most `FEED_MAX`: `{ h: hour, k: 'money'|'skill'|'card'|'uni'|'job'|'life'|'family'|'market'|'auto'|'health', t: 'Salary +{n}', p: { n: 26400 }, undo: null | { card, choice } }`. `t` is an **English key** translated on display (`tr(t, p)`); params named `skill`, `meter`, `home`, `card`, `subject`, `part`, `title` hold **ids** the UI turns into names, numbers are formatted by the UI. The sim writes feed keys only through `Events.feed(k, t, p)`, so the keys sit in the sim's source (the owner adds them to its `sim`/area section of the language tables). **One line a card:** a card that pauses gets its line when it is answered; one that does not pause (`'never'`) gets its line when it comes (`k: 'card'`, `p.card`), and its answer after `wait` days fills that same line (`k` `'auto'`|`'card'`, `p.choice`, `undo`) instead of adding a second one.

## 11. Saves and storage

`core/storage.js`: `Store.get/set/remove/json/setJson/keys/size/clearOwn`, every key `devLife.…` (Store refuses others), a failed `set` returns false with `Store.lastError = 'quota' | 'blocked'`; in Node `Store.use(Store.memory(quota))`.

| Key (`KEYS`) | Holds |
|---|---|
| `devLife.life.v1.a` / `.b` | the running life, two rotating slots: an envelope |
| `devLife.life.v1.bday` | the envelope of the last birthday |
| `devLife.life.v1.log` | `{ v: 1, sum, years: [compact year] }` — the past years (YearLog), written on the birthday |
| `devLife.lock` | `{ tab: id, at: ms }` — the open tab's heartbeat (`LOCK_HEARTBEAT_MS`, stale after `LOCK_STALE_MS`) |
| `devLife.gallery` | `{ v: 1, sum, lives: [entry], gone: [[id, ms]] }` (S5·A defines the entry, ≈ 10 KB; `gone`: the lives deleted, for the cloud merge) |
| `devLife.codex` · `devLife.dictionary` | `{ opened: [ids] }` · `{ met: { id: hour }, opened: [ids] }` — kept across lives |
| `devLife.settings` | `{ speed: 1, autoPause: 'all'|'important'|'none', whileAway: false, bubbles: true, simple: false, units: 'metric'|'imperial', music: true, pace: 1|2|4|8 }` |
| `devLife.difficulty` · `devLife.sound` · `devLife.lang` | `'medium'` · `'on'|'off'` · `'en'|'ru'|'sv'` |
| `devLife.cloud` · `devLife.auth` | `{ user, email }` the Google account the life syncs with · its Supabase session (supabase-js; also `devLife.auth-code-verifier` during a sign-in) — [cloud-save.md](cloud-save.md) |

**The envelope (save format v1):**

```js
{ game: 'dev-life', v: 1, seq: 41, savedAt: 1764331200000, sum: 'a3f09c1e', state: S }
// sum = Rng.hash(JSON.stringify(state)).toString(16).padStart(8, '0'), checked on load
```

- `Save.write()` writes the slot with the lower `seq` (or the empty one); `Save.load()` takes the highest `seq` whose JSON parses and whose `sum` matches, else the birthday slot (and says so), else null.
- `v` is the state's version (`State.VERSION`); `Save.migrations[v](state) → state` lifts v to v + 1 step by step. Fields the code does not know are kept and written back.
- **Export file** `dev-life-<name>-<yyyy-mm-dd>.json`: `{ game: 'dev-life', v: 1, exportedAt, sum, state, log: [years], codex, dictionary }` (`Save.export()`; `sum` the state's checksum, `codex` / `dictionary` the collections kept across lives). An import takes the log and the collections in (`Save.adopt(state)`, game.js's `continueLife`).
- **Two tabs** (S5·B): `Save.tab` is this tab's id in `devLife.lock`; while another live tab holds the lock `Save.write()` writes nothing and emits `saveFailed` `{ why: 'locked' }`. The start screen's view `'elsewhere'` says "Dev Life is open in another tab" with **Use here** (`Game.takeOver()`: the life read again from the slots); `StartScreen.lost` is true in the tab that had the life and stopped saving (its text says so).
- **While away** (S5·B): `Save.awayHours(seconds)`, `Save.awayBegin(hours)` → a job, `Save.awayStep(job, hours)` → done (the Bus muted, the autopilot answering, the birthday slot written on a birthday passed), `Save.awaySummary(job)` → the "While you were away" card (game.js: `Game.away` while it runs).
- **A full device:** a write that does not fit makes room in this game's own keys only, oldest details first — the birthday slot, the oldest years of the log, the oldest Gallery life's photos (only a Gallery whose `sum` is `Rng.hash` of its lives, as `sim/gallery.js` writes it) — and emits `saveSqueezed`.
- **The cloud save:** a write or a removal of a key that travels (`SYNCED_KEYS`: the slots, the log, the Gallery, the Codex, the Dictionary) calls `Store.onWrite` (core/cloud.js schedules an upload) except inside `Store.quietly(fn)` (the merge). `Save.newest()` the newest slot's envelope, `Save.take(env)` another device's envelope as the running life (`from: 'cloud'`, `Save.lastLoad.cloud`); `CloudSave.snapshot()` / `merge(row)` / `hashes(copy)` in `sim/cloudsave.js`; `Gallery.box()` / `Gallery.merge(box)`. See [cloud-save.md](cloud-save.md).
- The sim saves nothing by itself: game.js calls `Save.write()` every `AUTOSAVE_SECONDS`, after every decision and on `visibilitychange`/`pagehide`/`freeze` (synchronous). The bot and save-check call it directly.

## 12. Texts, terms, the UI

**Texts** (`core/i18n.js`): every visible text is `tr('English text', { params })`; the tables `TEXT_RU`/`TEXT_SV` are keyed by the English. `I18N.set(lang)`, `I18N.onChange(fn)` (a screen redraws), `I18N.applyDom()` for `[data-i18n]`/`[data-i18n-title]` in index.html, `I18N.buildPickers(root)` fills `.langPick` with EN · RU · SV. Formats: `fmtNum`, `fmtMoney`, `fmtDelta`, `fmtDate(hour)` → *Mon 14 Mar 2016*, `fmtDateLong(hour)` → *1 September 2010*, `fmtMonth(hour)` → *March 2016*, `fmtTime(hour, frac)` → *21:40*. Texts from `data/` go through `tr(entry.name)` — `tools/i18n-check.js` cannot see them, so their owner adds them to its sections by hand (and `terms-check.js` checks the marks). An id never reaches the screen.

**Terms** (spec/words.md): `[[stipend]]` shows the term's name in the current language, `[[the stipend's|stipend]]` the given words. `ui/glossary.js` (working now): `Glossary.html(text)` → escaped HTML with `<span class="term" data-term="id">…</span>`, `Glossary.plain(text)` → the words without marks (a canvas, a `title`), `trh(key, params)` = `Glossary.html(tr(key, params))` — **use `trh` for every text put into `innerHTML`** (it also escapes). S2·D adds the bubble (a tap on `.term`), the ✨ and the Dictionary.

**Icons:** type the emoji or arrow in the text as usual — the Icons engine draws it in the page. On a canvas use `Icons.draw(ctx, char, x, y, size, color)` or `Icons.drawText(ctx, text, x, y, color)`; never `fillText` a symbol, never a symbol in CSS `content`. The integrator runs `tools/icons-build.js` at the merge.

**The roots** (in index.html; a module creates its own DOM inside its root, nothing else):

| Root | Module |
|---|---|
| `#scene` (canvas) | `Scene` |
| `#hud` · `#banner` | `HUD` |
| `#tabbar` · `#sheet` | `Tabs` (the open tab's `render(el)` gets a child of `#sheet`) |
| `#screen` | full screens: `Shop`, `AssemblyUI`, `CodexUI`, `Birthday`, `Memoir`, `GalleryUI` (one at a time) |
| `#cards` | `Cards` (also `OfferCompare`, `InterviewUI` through it) |
| `#pop` | `Why` sheets, `Glossary` bubbles and the Dictionary |
| `#overlay > #start` · `#pause` | `StartScreen` · `PauseMenu` |

**The flow** (game.js, integrator) — the screens call these, never change the speed or the life themselves:

```js
Game.newLife(opts)           // opts = State.newLife's (name, look, born, background, dreams, difficulty); the seed from
                             // the clock; the old saves cleared; the time starts at the setting's speed
Game.continueLife(state)     // a saved or imported life, paused on the same minute, card and tab (S.ui.tab, S.ui.dict)
Game.setSpeed(0..3) · Game.pause() · Game.resume() · Game.speed
Game.skip() · Game.skipping  // ⏭ (again: stop) · true while it runs
Game.setDifficulty(level)    // in a running life: S.difficulty and S.difficultyLog (the next life's is devLife.difficulty)
Game.save() → bool           // the life into its slot now
Game.insets                  // { top, right, bottom, left } CSS px the HUD covers, measured every INSETS_POLL_MS → Scene.setInsets
Game.takeOver()              // "Use here": this tab takes the life over from another one (§ 11)
Game.away · Game.forwarding  // the While-away run · a typical life of Shift+2…7, lived a slice a frame (Cheats.forwardStep)
```

game.js also opens what the life asks for: a new offer's comparison by the auto-pause (`Offers.pause(offer)` → `'important'|'never'`), the 💼 tab on a promotion or a layoff, the full screen a saved life was on (`PcTab.reopen()`; `PcTab.closeScreen()` when a life is left), an interview going on, a banner on `delivery`, 🖥️ on a tap on the desk (`Scene.pick`), the birthday report on `birthday` (`Birthday.open()`; Shift+B too) and on the 50th the Memoir; Shift+H calls `CodexUI.showAll(true)`.

A card that pauses: after the hours' step game.js finds it in `S.events.open`; on *Auto-pause: None* its `auto` choice (else its `ignore` one) answers it unless it is `pause: 'always'`; else game.js pauses and calls `Cards.show(S.events.open)`, and **after the answer the time runs on at the speed it had** (the next waiting card first). `fx.open` (`open` on the Bus) opens a tab, the Dictionary, the shop or the Codex after the card. The sim saves nothing: game.js saves every `AUTOSAVE_SECONDS` while the time runs, ≈ 30 ms after a decision (`cardDone`, any `change`, a `pointerup`), synchronously when the page is hidden (and pauses), the birthday slot after the birthday's step. Space / Enter click the visible `#overlay` `button.primary`; on a card only a harmless one (*OK*, *Later*) is `primary`.

**The sim's hooks between modules** (each named in its file's header): `Home.rent() / commuteHours() / choresHours() / mods() / value()` (sim/routine.js, sim/meters.js, sim/money.js), `Autopilot.answer(instance)` (sim/events.js on *Auto-pause: None*, sim/cheats.js), `Computer.deskMods(hour) / pcMods() / learnFit(skill)` (sim/meters.js, sim/skills.js), `People.household() / onMove(homeId)`, `Body.ill() / burnoutPhase()`.

**The 🏠 Life tab's calls** (S4·D over S4·A): `Home.def / available / quote / move / pick / buyHelper / dropHelper / buyFurniture / setFood / setCoffee / value / rate / size / fits / income` (`quote(id).bank`: the loan's month, the years, the bank's check), `People.household / kidStage / kidAge / next / circle / parentsAge / setLooking / setMoney / rename / adoptPet`, `Body.ill / burnoutPhase`, `Autopilot.RULES / has / setRule / setOn / why / nudges`.

**The sim's setters the screens call:** `Routine.set(kind, act, hours)`, `Routine.preset(id)`, `Routine.choose(key, value) → bool` (`method`, `uniShare` 0..1 in 0.1 steps, `sport`, `hobby`, `side`), `Routine.preview(plans)`; `Skills.toggle(id)` / `Skills.setFocus(ids)` (the skills in focus: 📚 and the 🗓️ day plan; `Skills.target()` the skill learned now and why, `Skills.pool()`), `Career.setMethod(id)` (the way of learning); `Events.choose(iid, choiceId)`; `University`'s actions and `University.stipendNext()` (the 🎓 tab); `Money.move`, `Money.fundInfo()`, `Home.repayQuote(kr)` / `Home.repay(kr)` (the 💰 tab: the fund, the mortgage paid back early).

**Tabs** (`ui/tabs.js`):

```js
Tabs.register({ id: 'uni', icon: '🎓', title: 'University', order: 20,
  visible: () => S.uni.status === 'studying',   // in place of 'career'
  render(el) { … },                             // builds the tab into el (texts through trh)
  refresh(el) { … } });                         // a few times a second while open (numbers only)
Tabs.open('uni'); Tabs.close(); Tabs.current    // S.ui.tab follows
```

Tab ids and order: `day` (ui/routine.js) 10, `uni` 20, `career` 20, `learn` 30, `pc` 40, `life` 50, `money` 60, `goals` 70. A tab file registers itself at load (`Tabs.register` runs when the script loads, after `ui/tabs.js`).

**Cards** (`ui/card.js`):

```js
Cards.show(instance);                           // a data/events.js card: a choice calls Events.choose(iid, choiceId)
const close = Cards.open({ title, text, params, art,
  choices: [{ label, fx, odds, disabled: 'why not', primary: false, onPick() { … } }], wide: false });
Cards.fxHtml(fx, odds) → html                   // the effects line, the same everywhere
```

A card takes **no tap for `CARD_ARM_MS`** after it shows (and again when it comes back on top of the stack): at ▶▶▶ a card can come under a finger already on its way to the tab bar — on a phone its bottom sheet covers the bar — and is never answered unseen.

**Why?** (`ui/why.js`): `Why.register(kind, (arg) => ({ title, rows: [{ text, params, value }], fix: { label, run } }))`, `Why.open(kind, arg)`. Kinds: `meter` (arg a meter id; rows from `Meters.causes(id)` → `[{ text, params, perWeek }]`), `money` (`Money.monthLines()` → `[{ line, dir: 'in'|'out', kr }]`, kr positive, biggest first; the sheet names a line by `MoneyTab.lineKey(line)`), `burnout`, `chance`, `part`, `skill`. The sim provides the numbers as English keys + params; the sheet translates.

**HUD:** `HUD.init()`, `HUD.update(S)` (called every frame by game.js; redraws only what changed — the clock, the speeds and the *now* line every frame, in step with the scene drawn from the same `S.now`; the rest at most every `HUD_REFRESH_MS`), `HUD.show(on)` (the start screen hides it), `HUD.banner(text, params, ms)`.

## 13. Drawing

The scene draws **from a view**, not from the sim: `Scene.view(S)` is the only reader of `S` in render/, so a fixture is all a frame needs.

```js
Scene.attach(canvas)               // sizes it to the window × devicePixelRatio, keeps it sized; draws in CSS px
Scene.view(S) → { hourF: 21.67, date: { y, m, d, dow }, day, season, weather: 'clear'|'rain'|'snow'|'cloudy', snow, year,
                  homeId, now: S.now, out, vignette (S.now.vignette when out), hero: HeroArt.params(S, pose) + { spot, hold },
                  others: [PeopleArt params + { x, y, facing, heightCm, weightKg, clothes, colors, room, hold }], cast,
                  desk: S.desk.items, pc: { kind, glow: 0..1, model }, lights: { lamp: 0..1, monitor: 0..1, item, on: [bool per
                  layout light] }, pops: [{ icon, sign, t }] }      // cast: the recurring people's looks (for the vignettes)
Scene.frame(S, dtReal)             // one frame (game.js each frame; a steps file once; 0 draws at once, every walk settled)
Scene.pick(x, y) → 'desk' | 'window' | 'hero' | null    // the vignette's panel is 'hero'
Scene.setInsets(fn)                // fn(w, h) → { top, right, bottom, left } CSS px the HUD covers (game.js: Game.insets);
                                   // the home is fitted into the rest
Scene.layout() → { x, y, w, h, scale, area: { x, y, w, h }, pans }   // the home's box in the last frame (CSS px; S6·C: the
                                   // tools check the home fits beside the meters)
Scene.debug                        // { weather, season } overrides for the tools' screenshots (null = from the state)
```

`Scene.view(S)` also carries `extras` (`S.desk.extras`), `job: { kind, where, title } | null` and `kids` (the vignettes' places read them), and the family at home comes from `PeopleArt.household(S, L, { spot, hourF, dow, day })` → others (the partner, the kids by age, the pet, the parents at theirs; at family time they gather around the hero).

- **Units: metres.** A home layout and the hero are in metres; a `scale` is **px per metre**; in a layout **y runs down** from the top-left corner of the home's inside (a room's floor at `y + h`). A pose is drawn at its **support point** (x, y): the feet standing or walking, the floor under the seat sitting (desk, sit, eat, play), the mattress under the hips lying or reading in bed (sleep, read) — a spot's (x, y) is that point.
- The scene draws `S.now` as the sim set it (§ 3): the hero at the spot of a `'home'` activity, or out through the door with the vignette `S.now.vignette` laid over the home; it never guesses a place (an `'out'` activity without one gets the neutral stand-in).
- `Palette.at(hourF, season)` → `{ sky, skyLow, wall, wallShade, floor, ink, light, lamp, glow, night, sun, sunUp, golden, morning }` (colours; `night` 0..1, `sun` the daylight 0..1, `sunUp` along the sun's arc, `golden` near sunrise / sunset, `morning` before noon), `Palette.mix(a, b, t)`, `Palette.shade(c, k)`, `Palette.rgba(c, alpha)`, `Palette.daylight(season)` → `{ rise, set }`, `Palette.phase`, `Palette.rgb`; the swatches `SKIN HAIR GREY_HAIR CLOTHES TOPS WOOD FABRIC METAL`.
- `HeroArt.draw(ctx, x, y, scale, p)`, `p = { pose, t (s), facing: 1|-1, age, heightCm, weightKg, look, glasses, clothes: 'hoodie'|'shirt'|'sweats'|'suit'|'pyjamas'|'sport'|'coat', mood, from, blend: 0..1 (a tween from the pose `from`), colors: { top, top2, bottom, shoes }, seed, shadow: false, tired, hold: 'mug'|'guitar' }`; poses `sleep desk read walk stand sit run eat play cheer phone write talk cook board` (`HeroArt.POSES`); `HeroArt.params(S, pose)` from the state (age from `Cal.age`, clothes by `HeroArt.clothesFor(S, pose)`: the activity, the place, the season and the year); `HeroArt.bounds(x, y, scale, p)` → a box in px (`Scene.pick`), `HeroArt.measures`.
- `RoomsArt.layout(homeId) → { id, w, h, rooms: [{ id, kind, x, y, w, h }], window: { room, x, y, w, h } (the first of) windows, walls (the partitions, seen cut), spots: { act: { room, x, y, pose, facing } }, others: { who: { key: { x, y, pose, facing, room, hold } } }, lights: [{ id, kind: 'ceiling'|'desk', x, y, owner, room }], anchors: { pc, desk, bed, door: { x, front }, maxPc: { user } … }, shared }` (every activity with `place: 'home'` has a spot; `door` is where the hero leaves and comes back, `front` = through the front wall), `RoomsArt.draw(ctx, layout, cam, light, opts)` with `cam = { x, y, scale }`, `opts = { desk: S.desk.items, seed }`, `RoomsArt.FLOOR`. Drawn: `dorm`, `shared-flat`; any other id a neutral one-room home.
- `Vignettes.draw(ctx, rect, id, view, t) → { x, y, scale } | null` (ids `lecture exam campus-cafe it-club office meeting gym park cafe conference kindergarten train` = `Vignettes.IDS`, and the card pictures `dorm`, `party`, `family` — the living room of an evening, the hero and the partner on the sofa and the kids there are at their real ages, read from the view's `partner` and `kids`; returns where the hero's head is — the scene floats the pop-ups there — and px per metre, one object reused, or null when the hero is not in the picture; `Vignettes.has(id)` → the place is drawn, not the neutral stand-in; a place in `PLACES` is `{ w, h, minW, focus, top, windows: [{ x, y, w, h }], bg(g, view, R), live(g, view, t), tint(pal) }`, S3·D adds its places in that shape), `CityArt.draw(ctx, rect, { year, hourF, season, weather, seed })`, `FurnitureArt.draw(ctx, id, x, y, scale, opts)`, `PartsArt.draw(ctx, partOrId, x, y, w, h, { view: 'shop'|'desk'|'assembly'|'codex' })`, `PeopleArt.draw(ctx, x, y, scale, { who, age, look, pose, t })`, `DeskView.draw(ctx, rect, S, t)`, `AssemblyView.draw(ctx, rect, asm, t)` / `hit(x, y)`, `Photo.draw(ctx, rect, photo, opts?)` — `opts` the look and the people a Gallery entry does not keep in its photos (`{ look, heightCm, people, kidBorn, caption, frame, scale }`; without it they come from `S`) — and `Photo.castOf(album)` → `{ kidBorn: { id: year } }` (the kids' birth years from the first photo they are in, for the Memoir and the Gallery). `RoomsArt.draw`'s `opts` take `extras: S.desk.extras` too.
- **Unknown ids draw something neutral** (a part by its kind, an item by its slot, a home as one room) — the fixtures use ids data/ does not define yet.
- Cache sprites (an offscreen canvas per drawing and size); redraw at a capped rate when nothing moves (spec/screens.md › Performance). Weather and cosmetic variety come from `Rng.stream` (§ 2).

## 14. Node: loading the sim

`tools/sim-files.js` lists the files Node loads, in index.html's order — `constants.js`, `data/` (without the icons and, unless asked, the language tables), `core/bus|rng|calendar|storage.js`, every `sim/` file — and runs them into one `vm` context, where the files' top-level `const`/`let` are shared as in the page:

```js
const { load } = require('./sim-files');                 // from dev-life/tools/
const ctx = load({ texts: true, fixtures: true, storage: true, overrides: { DAY_SECONDS: '[0, 1, 1, 1]' } });
ctx.run("S = State.newLife({ seed: 7 }); Clock.advance(24 * 365)");
console.log(ctx.run('S.money.cash'));
```

`texts` adds the language tables and `core/i18n.js` (`tr`, the formats); `fixtures` adds `tools/fixtures/*.js`; `storage` an in-memory `localStorage` (a number = its quota in characters); `overrides` replaces a `const NAME = …;` line for a trial. A new sim file goes into `SIM` there and into index.html in the same change. Long runs: `os.setPriority(BELOW_NORMAL)` and a wall-clock limit (docs/testing.md).

## 15. Fixtures

`tools/fixtures/*.js` — hand-written sample states, each a function on `globalThis.FIXTURES` that builds on `State.newLife` (so the shape stays the contract's) and returns a fresh state:

| Name | Moment | What is in it |
|---|---|---|
| `dorm-2010` | Wed 13 Oct 2010 21:30, ch 1 | 18, studying at the dorm desk on the old laptop, Max, first semester, no stipend yet, *Modest* parents (4 500), 3 550 left of the 6 000 |
| `flat-2016` | Mon 14 Mar 2016 21:40, ch 2 | 23, junior web dev (BYOD, 34 700 before tax, 26 400 after), rented studio (6 700), the first PC (the 2011 build) upgraded to 16 GB, dating Sam, a backend course — spec/screens.md's main screen (🪙 48 200) |
| `family-2025` | Wed 18 Jun 2025 19:12, ch 5 | 32, lead (hybrid, company laptop, 73 000 before tax), married, Mia 1, Byte, own 3-room flat (mortgage 13 500 a month) with a study, the 2020 build, AI tools 4 |
| `house-2038` | Sat 2 Oct 2038 10:24, ch 7 | 46, remote architect at big tech (124 000 before tax), house with a garden, Mia 14, Leo 11, a 2036 workstation of invented models, AR glasses, out running (vignette `park`) |

- **Node:** `load({ fixtures: true }).run("S = FIXTURES['flat-2016']()")`. **Browser** (a `tools/cdp.js` steps file): `await ev(fs.readFileSync('<repo>/dev-life/tools/fixtures/flat-2016.js', 'utf8')); await ev("S = FIXTURES['flat-2016'](); Scene.frame(S, 0)")` — or any UI module's render.
- `node dev-life/tools/fixtures-check.js` checks every fixture against `State.newLife`'s shape, the 24-hour plans and the meters' range, prints a line about each and lists the ids still **waiting for data**. These ids must be defined by their owners (or the fixture changed by the integrator):
  - **S3·B, parts:** `i5-2500k asus-p8z68-v vengeance-ddr3-4g crucial-m4-128 wd-blue-1t radeon-hd-6870 corsair-cx500 fractal-define-r3 cm-hyper-212-evo` (spec/computer.md's 2011 build) · `ryzen7-3700x msi-b550-tomahawk gskill-ddr4-16g samsung-980-pro-1t rtx-3070 corsair-rm750x fractal-meshify-c noctua-nh-u12s noctua-a12x25` (the 2020 build) · `ryzen9-13950x asus-proart-x1070 kingston-ddr6-64g samsung-1290-pro-8t rtx-8080 seasonic-prime-1000 fractal-north-xl noctua-nh-d17` (2036, invented, *forecast*).
  - **S3·B, desk:** (`small-desk stool ceiling-light earbuds` are written) `office-chair-basic dell-u2414h membrane-keyboard basic-mouse desk-lamp closed-headphones standing-desk ergonomic-chair top-ergonomic-chair dual-27-qhd dual-arm mechanical-keyboard vertical-mouse split-keyboard nc-headphones webcam-1080 webcam-4k ar-glasses window-place`; extras `plant-small plant-big poster-space family-photo cat-bed shelf-books whiteboard acoustic-panels`.
  - **S4·A, homes:** `rented-studio own-flat-3 house-garden`. **S3·A:** company kinds and titles as in § 9.
- From session 3 `tools/make-fixtures.js` writes them from bot lives at the same moments, keeping the names.

## 16. The shared files and their sections

`constants.js`, `styles.css`, `data/lang-ru.js`, `data/lang-sv.js` are split by marked sections (`// ── university · owner: session 2 · track A ──`), with blank lines between them. **A track writes only inside its own section** (git then merges the branches without conflicts). A language table's key may stand only **once in the whole table**: search before adding; a word two areas need goes to `common` (S2·D) — ask in the report if `common` is not yours.

| Section | constants.js | styles.css | lang-ru / lang-sv |
|---|---|---|---|
| integrator | `time`, `difficulty`, `state` | `base`, `start` (until S2·D) | `basics` (meters, activities), `start` (until S2·D), `skills` (→ S3·A), `cheats`; the months in `common` |
| S1·A core sim | `sim · clock and routine`, `· meters and body`, `· money`, `· skills and learning`, `· events engine`, `· save and year log` | — | `sim` (the core's feed lines) |
| S1·B → S2·C scene | `scene timing` | `scene` | — |
| S2·A university | `university` | — | `university` |
| S2·B words and cards | — | — | `events · student cards` |
| S2·D UI kit | `ui` | `common`, `hud`, `card`, `routine`, `tabs`, `why and glossary`, `pause` | `common`, `hud`, `card`, `routine`, `tabs`, `why and glossary`, `pause and settings`, `start` |
| S3·A career | `career, offers and market` | — | `career`, `skills` |
| S3·B computer | `computer and desk` | — | `computer` |
| S3·C career UI | — | `career-ui` | `career-ui` |
| S4·A life | `life: people, home, illness, autopilot` | — | `life` |
| S4·B timeline | — | — | `timeline`, `events · history, market, life and mishap cards` |
| S4·C PC building | `pc` (the assembly's XP, Mood, the paste) | `pc` | `pc-ui` |
| S4·D homes and family | — | `life-tab` | `life-tab` |
| S5·A goals | `goals and the Gallery` | — | `goals and the Gallery` |
| S5·C reports | — | `reports` | `reports` |
| S5·D sound | `sound` | — | — |
| S6·A balance | **all of `constants.js`** (that session only) | | |
| S6·B texts · S6·C phones | | **all of `styles.css`** (S6·C) | **all of both tables** (S6·B) |

`data/events.js` and `data/glossary.js` have two marked sections each (S2·B / S4·B) in the same way.

## 17. Known gaps and decisions to make

Everything the tracks' notes listed up to session 6 is built and in the parts above (the cheats, the Gallery, the saves, the Bus, the drawing APIs). **Still open after session 7:**

- **The new fields of § 4** are added by the modules' `ensure()`, not by `State.newLife` (`State.VERSION` is still 1): the next state version takes them in with a migration.
- **HISTORY's `opens`** read by the sim: `agents` and `fourday` (sim/career.js), `ai` through `Skills.isOpen`; `containers`, `remote`, `robot`, `ar-glasses` and `tutor` (learning ×1.5) are not applied yet.
- **The flag `maxStartup`** (a student card) is read by no one: Max's startup offer of chapter 3 or 5 does not look at it.
- **The market's news lines** (`data/market.js`) keep their old English (`docs/texts-audit.md`): the Life feed saves a news line as its English key, so a rename needs a save migration of the feed's keys.
- **A birthday passed While away** writes the birthday slot but shows no birthday report on coming back.
- **XMP** is shown in the BIOS but not modelled: `Computer.perf` takes the memory stick's own speed (ui/assembly.js, `// CONTRACT:`).
- **Shift+X** passes the first subject without a grade from sim/cheats.js itself: `University.cheatPass()` was never needed.

**Earlier notes, still true:** the Life feed's keys are English texts passed to `Events.feed`, not to a literal `tr()`, so `tools/i18n-check.js` does not see them — `tools/terms-check.js` lists the feed keys missing from the tables; the money's starting numbers in `constants.js › state` follow the specs' tables (the dorm 3 000, parents' help 7 000 / 4 500 / 0, −500 a year, savings 6 000).
